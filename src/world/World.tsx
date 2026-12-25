import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { EquirectangularReflectionMapping, MathUtils, NeutralToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderTarget, type Camera, type Group, type Object3D, type Texture, type WebGLRenderer } from 'three';
import { Pace } from '../lib/pace';
import type { Quality } from '../lib/quality';
import { loadPicture } from './assets';
import type { WorldEvents } from './mount';
import { preloadWorld } from './preload';
import { settings } from './settings';
import { createCourse, createView, lookUp, placesIn, viewAt, type Course, type RouteName, type StageName, type View } from './shots';
import { ForestPhoto } from './stages/ForestPhoto';
import { Ridge } from './stages/Ridge';
import { Sea } from './stages/Sea';
import { Valley } from './stages/Valley';
import { input } from './state';

const mist: Record<StageName, string> = { valley: '#c9d3d6', sea: '#c4a89b', forest: '#d3dde1', ridge: '#dfe9f2' };
const reflections: Partial<Record<StageName, string>> = { valley: 'sky-valley.webp', sea: 'sky-sea.webp', ridge: 'sky-snow.webp' };

/** Stages that have all their files, by name. */
type Loaded = Map<StageName, Group>;

/** Frames each stage is drawn behind the preloader, so nothing is prepared for the first time while scrolling. */
const WARM_FRAMES = 4;
/** After this many milliseconds the journey starts without the stages that are still loading. */
const PATIENCE = 20000;
/** Some busy graphics cards never report that the programs are ready. After this many milliseconds the page stops asking. */
const TRANSLATION_LIMIT = 6000;
const MEASURED_FRAMES = 24;
const FEWEST_PIXELS = 420_000;
/** Seconds per frame that no setting can turn into motion. Such a device gets the pictures instead. */
const HOPELESS = 1 / 7;

interface DirectorProps {
	course: Course;
	view: View;
	veil: HTMLElement;
	loaded: Loaded;
	/** Most pixels to draw at the start. */
	pixels: number;
	pixelRatio: number;
	events: WorldEvents;
}

async function loadSky(file: string): Promise<Texture> {
	const sky = await loadPicture(file);
	sky.mapping = EquirectangularReflectionMapping;
	return sky;
}

/** Lets the graphics driver translate all programs at once and in the background, instead of one by one while the page waits. */
async function translate(gl: WebGLRenderer, camera: Camera, loaded: Loaded, skies: Map<StageName, Texture>): Promise<void> {
	const mirror = new WebGLRenderTarget(1, 1);
	const work: Promise<unknown>[] = [];
	for (const [name, group] of loaded) {
		// A scene of its own, so only this stage's lights and sky count.
		const stage = new Scene();
		const file = reflections[name];
		if (file) {
			const sky = await loadSky(file);
			skies.set(name, sky);
			stage.environment = sky;
		}
		stage.children.push(group);
		group.visible = true;
		work.push(gl.compileAsync(stage, camera));
		// Things reflected in water are drawn into a texture, which needs programs of its own.
		gl.setRenderTarget(mirror);
		work.push(gl.compileAsync(stage, camera));
		gl.setRenderTarget(null);
		group.visible = false;
	}
	await Promise.all(work);
	mirror.dispose();
}

/** Prepares every stage, then moves the camera, switches stages and draws the mist between them. */
function Director({ course, view, veil, loaded, pixels, pixelRatio, events }: DirectorProps) {
	const names = course.stages;
	const scene = useThree((state) => state.scene);
	const size = useThree((state) => state.size);
	const setDpr = useThree((state) => state.setDpr);
	const gl = useThree((state) => state.gl);
	const memory = useMemo(
		() => ({
			phase: 'load' as 'load' | 'translate' | 'warm' | 'measure' | 'open' | 'closed',
			since: performance.now(),
			queue: [] as StageName[],
			frames: 0,
			spent: 0,
			rounds: 0,
			hopeless: 0,
			pace: new Pace(pixels, Math.min(pixels, Math.max(FEWEST_PIXELS, size.width * size.height * 0.2))),
			lean: false,
			journey: input.journey,
			x: 0,
			y: 0,
			veil: 0,
			ending: 0,
			skies: new Map<StageName, Texture>(),
			stage: '' as StageName | '',
			position: new Vector3(),
			target: new Vector3(),
		}),
		[pixels],
	);

	const fit = () => {
		const most = memory.pace.pixels(memory.stage || names[0]);
		setDpr(Math.min(devicePixelRatio, pixelRatio, Math.sqrt(most / (size.width * size.height))));
	};
	useEffect(fit, [size.width, size.height]);

	// Drivers restart and phones take memory back. If the picture does not return soon, the stills take over.
	useEffect(() => {
		let timer = 0;
		const lost = () => {
			clearTimeout(timer);
			timer = window.setTimeout(events.onFail, 2000);
		};
		const restored = () => clearTimeout(timer);
		gl.domElement.addEventListener('webglcontextlost', lost);
		gl.domElement.addEventListener('webglcontextrestored', restored);
		return () => {
			clearTimeout(timer);
			gl.domElement.removeEventListener('webglcontextlost', lost);
			gl.domElement.removeEventListener('webglcontextrestored', restored);
		};
	}, [gl, events]);

	const show = (stage: StageName) => {
		memory.stage = stage;
		memory.pace.enter(stage);
		fit();
		loaded.forEach((group, name) => (group.visible = name === stage));
		veil.style.backgroundColor = mist[stage];
		scene.environmentIntensity = 0.45;
		const sky = memory.skies.get(stage);
		if (sky) scene.environment = sky;
		else if (reflections[stage]) {
			// This stage arrived after the others were prepared.
			loadSky(reflections[stage]).then((late) => {
				memory.skies.set(stage, late);
				if (memory.stage === stage) scene.environment = late;
			}, () => {});
		}
	};

	/** Without culling, everything in the stage is sent to the graphics card at once. */
	const cull = (stage: StageName, on: boolean) =>
		loaded.get(stage)?.traverse((part: Object3D) => {
			if (!on) part.userData.culled = part.frustumCulled;
			part.frustumCulled = on ? part.userData.culled : false;
		});

	/** Leaves out the trees around each measured one, on devices that need it. */
	const thin = () => {
		if (memory.lean === memory.pace.lean) return;
		memory.lean = memory.pace.lean;
		loaded.get('valley')?.traverse((part) => {
			if (part.layers.mask === 2) part.visible = !memory.lean;
		});
	};

	useFrame(({ camera }, frameTime) => {
		const delta = Math.min(frameTime, 0.1);
		const m = memory;
		const tall = size.width < size.height;
		const lens = camera as PerspectiveCamera;
		const fov = tall ? 62 : 42;
		camera.layers.enable(1);
		if (lens.fov !== fov) {
			lens.fov = fov;
			lens.updateProjectionMatrix();
		}

		if (m.phase === 'closed') return;
		if (m.phase !== 'open') {
			const start = viewAt(course, input.journey, view, tall).stage;
			if (m.phase === 'load') {
				const late = performance.now() - m.since > PATIENCE;
				if (loaded.size < names.length && !(late && loaded.has(start))) return;
				// The stage the visitor sees first comes last, because it stays.
				m.queue = names.filter((name) => loaded.has(name) && name !== start).concat(start);
				m.phase = 'translate';
				// If this fails or takes too long, the programs are made one by one while warming up.
				const limit = new Promise((done) => setTimeout(done, TRANSLATION_LIMIT));
				Promise.race([translate(gl, camera, loaded, m.skies), limit]).catch(() => {}).finally(() => (m.phase = 'warm'));
			}
			if (m.phase === 'translate') return;
			if (m.phase === 'warm') {
				if (m.frames === 0) {
					show(m.queue[0]);
					cull(m.queue[0], false);
				}
				viewAt(course, course.shots.findIndex((shot) => shot.stage === m.queue[0]), view, tall);
				if (++m.frames > WARM_FRAMES) {
					cull(m.queue[0], true);
					m.queue.shift();
					m.frames = 0;
					events.onProgress(0.85 + 0.15 * (1 - m.queue.length / names.length));
					if (!m.queue.length) m.phase = 'measure';
				}
			} else {
				// The first frames still carry work from before, so they do not count.
				viewAt(course, input.journey, view, tall);
				if (++m.frames > 8) m.spent += frameTime;
				if (m.frames < 8 + MEASURED_FRAMES) {
					// Keep measuring.
				} else {
					const average = m.spent / MEASURED_FRAMES;
					const changed = m.pace.judge(m.stage, average);
					m.frames = m.spent = 0;
					if (changed) fit();
					thin();
					if (changed && ++m.rounds < 4) {
						// Look again with fewer pixels.
					} else if (average > HOPELESS && ++m.hopeless < 3) {
						// It may only be busy for a moment.
					} else if (average > HOPELESS) {
						m.phase = 'closed';
						events.onFail();
					} else {
						names.forEach((name) => name !== m.stage && m.pace.guess(name, m.stage));
						m.journey = input.journey;
						if (view.stage !== m.stage && loaded.has(view.stage)) show(view.stage);
						m.position.copy(view.position);
						m.target.copy(view.target);
						m.phase = 'open';
						events.onReady();
					}
				}
			}
			camera.position.copy(view.position);
			camera.lookAt(view.target);
			return;
		}

		m.journey = MathUtils.damp(m.journey, input.journey, 4.5, delta);
		m.x = MathUtils.damp(m.x, input.pointerX, 2, delta);
		m.y = MathUtils.damp(m.y, input.pointerY, 2, delta);
		viewAt(course, m.journey, view, tall);
		m.ending = MathUtils.damp(m.ending, input.ending, 4.5, delta);
		lookUp(course, view, m.ending);

		// The next stage appears only once the mist is thick, however fast somebody scrolls.
		const waiting = view.stage !== m.stage || !loaded.has(view.stage);
		const rushing = m.veil > 0.5 && Math.abs(input.journey - m.journey) > 0.45;
		const wanted = waiting || rushing ? 1 : view.veil;
		m.veil += MathUtils.clamp(wanted - m.veil, -delta * 1.7, delta * 3.2);
		veil.style.opacity = m.veil.toFixed(3);
		if (view.stage !== m.stage) {
			if (m.veil > 0.98 && loaded.has(view.stage)) {
				show(view.stage);
				m.position.copy(view.position);
				m.target.copy(view.target);
			}
		} else {
			// A little inertia rounds off the corners between the planned shots.
			const follow = 1 - Math.exp(-7 * delta);
			m.position.lerp(view.position, follow);
			m.target.lerp(view.target, follow);
		}
		camera.position.copy(m.position);
		camera.lookAt(m.target);
		camera.rotateY(m.x * -0.035);
		camera.rotateX(m.y * -0.018);

		if (m.pace.feed(m.stage, frameTime)) fit();
		thin();
	}, -1);
	return null;
}

/** Joins the list of loaded stages once every file inside it has arrived. */
function Stage({ name, loaded, children }: { name: StageName; loaded: Loaded; children: React.ReactNode }) {
	return (
		<Suspense fallback={null}>
			<group
				visible={false}
				ref={(group) => {
					if (group) loaded.set(name, group);
					return () => void loaded.delete(name);
				}}
			>
				{children}
			</group>
		</Suspense>
	);
}

export interface WorldProps {
	route: RouteName;
	quality: Quality;
	veil: HTMLElement;
	events: WorldEvents;
}

export function World({ route, quality, veil, events }: WorldProps) {
	const options = settings[quality];
	const course = useMemo(() => createCourse(route), [route]);
	const places = useMemo(() => ({ valley: placesIn(course, 'valley'), ridge: placesIn(course, 'ridge') }), [course]);
	const view = useMemo(createView, []);
	const [loaded] = useState<Loaded>(() => new Map());
	useState(() => preloadWorld(options, course.stages, (part) => events.onProgress(part * 0.85)));
	return (
		<Canvas
			dpr={1}
			camera={{ fov: 42, near: 0.4, far: 6000 }}
			gl={{ alpha: false, antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
			resize={{ scroll: false }}
		>
			<Director course={course} view={view} veil={veil} loaded={loaded} pixels={options.pixels} pixelRatio={options.pixelRatio} events={events} />
			{course.stages.map((name) => (
				<Stage key={name} name={name} loaded={loaded}>
					{name === 'valley' && <Valley settings={options} seenFrom={places.valley} />}
					{name === 'sea' && <Sea settings={options} />}
					{name === 'forest' && <ForestPhoto progress={() => view.along} />}
					{name === 'ridge' && <Ridge settings={options} seenFrom={places.ridge} />}
				</Stage>
			))}
		</Canvas>
	);
}
