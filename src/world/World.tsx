import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { EquirectangularReflectionMapping, Group, MathUtils, NeutralToneMapping, PerspectiveCamera } from 'three';
import type { Quality } from '../lib/quality';
import { loadPicture } from './assets';
import { PhotoWorld } from './PhotoWorld';
import { settings, type Settings } from './settings';
import { createView, viewAt, type StageName, type View } from './shots';
import { Ridge } from './stages/Ridge';
import { Sea } from './stages/Sea';
import { Valley } from './stages/Valley';
import { input } from './state';

const names: StageName[] = ['valley', 'sea', 'forest', 'ridge'];
const mist: Record<StageName, string> = { valley: '#c9d3d6', sea: '#c4a89b', forest: '#d3dde1', ridge: '#dfe9f2' };
const reflections: Partial<Record<StageName, string>> = { valley: 'sky-valley.webp', sea: 'sky-sea.webp', ridge: 'sky-snow.webp' };

/** Moves the camera, switches stages and draws the mist between them. */
function Director({ view, veil, onStage }: { view: View; veil: HTMLElement; onStage: (stage: StageName) => void }) {
	const scene = useThree((state) => state.scene);
	const setDpr = useThree((state) => state.setDpr);
	const memory = useMemo(() => ({ journey: input.journey, x: 0, y: 0, slow: 0, stage: '' }), []);

	useFrame(({ camera, size }, frameTime) => {
		const delta = Math.min(frameTime, 0.1);
		const m = memory;
		m.journey = MathUtils.damp(m.journey, input.journey, 4.5, delta);
		m.x = MathUtils.damp(m.x, input.pointerX, 2, delta);
		m.y = MathUtils.damp(m.y, input.pointerY, 2, delta);

		const tall = size.width < size.height;
		camera.layers.enable(1);
		viewAt(m.journey, view, tall);
		camera.position.copy(view.position);
		camera.lookAt(view.target);
		camera.rotateY(m.x * -0.035);
		camera.rotateX(m.y * -0.018);
		const lens = camera as PerspectiveCamera;
		const fov = tall ? 62 : 42;
		if (lens.fov !== fov) {
			lens.fov = fov;
			lens.updateProjectionMatrix();
		}

		if (m.stage !== view.stage) {
			m.stage = view.stage;
			const wanted = view.stage;
			onStage(wanted);
			veil.style.background = mist[wanted];
			const file = reflections[wanted];
			if (file) {
				loadPicture(file).then((sky) => {
					if (m.stage !== wanted) return;
					sky.mapping = EquirectangularReflectionMapping;
					scene.environment = sky;
					scene.environmentIntensity = 0.45;
				});
			}
		}
		veil.style.opacity = view.veil.toFixed(3);

		// A device that stays under about 35 frames a second gets fewer pixels.
		m.slow = frameTime > 0.028 && frameTime < 0.5 ? m.slow + 1 : Math.max(0, m.slow - 2);
		if (m.slow === 90) setDpr(1);
	}, -1);
	return null;
}

function Stage({ shown, children, onReady }: { shown: boolean; children: React.ReactNode; onReady?: () => void }) {
	return (
		<Suspense fallback={null}>
			<group visible={shown}>
				{children}
				{onReady && <Ready onReady={onReady} />}
			</group>
		</Suspense>
	);
}

/** Reports once, after the first frames are on screen. */
function Ready({ onReady }: { onReady: () => void }) {
	const frames = useRef(0);
	useFrame(() => {
		if (++frames.current === 3) onReady();
	});
	return null;
}

function Stages({ view, stage, options, onReady }: { view: View; stage: StageName; options: Settings; onReady: () => void }) {
	// Load the stage in view first, then the next one, so visitors never wait for all of them.
	const [opened, setOpened] = useState<StageName[]>([stage]);
	const [ready, setReady] = useState(false);
	useEffect(() => {
		setOpened((before) => (before.includes(stage) ? before : [...before, stage]));
		const next = names[names.indexOf(stage) + 1];
		if (!ready || !next) return;
		const timer = setTimeout(() => setOpened((before) => (before.includes(next) ? before : [...before, next])), 400);
		return () => clearTimeout(timer);
	}, [stage, ready]);

	const report = useMemo(() => () => {
		setReady(true);
		onReady();
	}, [onReady]);

	const content: Record<StageName, React.ReactNode> = {
		valley: <Valley settings={options} />,
		sea: <Sea settings={options} />,
		forest: <PhotoWorld name="forest" progress={() => view.along} />,
		ridge: <Ridge settings={options} />,
	};
	const [start] = useState(stage);
	return names
		.filter((name) => opened.includes(name))
		.map((name) => (
			<Stage key={name} shown={name === stage} onReady={name === start ? report : undefined}>
				{content[name]}
			</Stage>
		));
}

export interface WorldProps {
	quality: Quality;
	veil: HTMLElement;
	onReady: () => void;
}

export function World({ quality, veil, onReady }: WorldProps) {
	const view = useMemo(createView, []);
	const [stage, setStage] = useState<StageName>(() => viewAt(input.journey, view).stage);
	const options = settings[quality];
	return (
		<Canvas
			dpr={[1, options.pixelRatio]}
			camera={{ fov: 42, near: 0.4, far: 6000 }}
			gl={{ alpha: false, antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
			resize={{ scroll: false }}
		>
			<Pause />
			<Director view={view} veil={veil} onStage={setStage} />
			<Stages view={view} stage={stage} options={options} onReady={onReady} />
		</Canvas>
	);
}

/** Stops drawing while an opened photo covers the page. */
function Pause() {
	const set = useThree((state) => state.set);
	const invalidate = useThree((state) => state.invalidate);
	useEffect(() => {
		const listen = () => {
			set({ frameloop: input.paused ? 'never' : 'always' });
			if (!input.paused) invalidate();
		};
		addEventListener('natours:pause', listen);
		return () => removeEventListener('natours:pause', listen);
	}, [set, invalidate]);
	return null;
}
