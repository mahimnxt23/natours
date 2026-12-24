import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { DirectionalLight, Fog, Group, HemisphereLight, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Quality } from '../lib/quality';
import { Land } from './Land';
import { Mist } from './Mist';
import { createMood, setMood, sunDirection, type Mood } from './mood';
import { cameraAt } from './path';
import { SeaScene } from './SeaScene';
import { input } from './state';
import { Trees } from './Trees';
import { Water } from './Water';

const settings = {
	high: { cell: 2.6, trees: 1900, water: 150, mist: 20, dpr: 1.75 },
	low: { cell: 3.8, trees: 700, water: 90, mist: 10, dpr: 1.25 },
} as const;

/** Moves the camera, light, fog and the CSS sky together. */
function Director({ mood, sky }: { mood: Mood; sky: HTMLElement }) {
	const sun = useRef<DirectionalLight>(null);
	const ambient = useRef<HemisphereLight>(null);
	const fog = useRef<Fog>(null);
	const setDpr = useThree((state) => state.setDpr);
	const memory = useMemo(
		() => ({ journey: input.journey, x: 0, y: 0, slow: 0, painted: -1, position: new Vector3(), target: new Vector3(), disc: new Vector3() }),
		[],
	);

	useFrame(({ camera, size }, frameTime) => {
		const delta = Math.min(frameTime, 0.1);
		const m = memory;
		m.journey = MathUtils.damp(m.journey, input.journey, 5, delta);
		m.x = MathUtils.damp(m.x, input.pointerX, 2.5, delta);
		m.y = MathUtils.damp(m.y, input.pointerY, 2.5, delta);

		const tall = size.width < size.height;
		cameraAt(m.journey, m.position, m.target, tall);
		camera.position.copy(m.position);
		camera.position.x += m.x * 1.6;
		camera.position.y -= m.y * 0.8;
		camera.lookAt(m.target);
		const lens = camera as PerspectiveCamera;
		const fov = tall ? 64 : 46;
		if (lens.fov !== fov) {
			lens.fov = fov;
			lens.updateProjectionMatrix();
		}
		camera.updateMatrixWorld();

		setMood(mood, m.journey);
		sun.current!.color.copy(mood.sun);
		sun.current!.intensity = mood.sunPower;
		ambient.current!.color.copy(mood.horizon);
		ambient.current!.groundColor.copy(mood.shade);
		fog.current!.color.copy(mood.horizon);
		fog.current!.far = mood.fogFar;

		m.disc.copy(sunDirection).multiplyScalar(1000).add(camera.position).project(camera);
		sky.style.setProperty('--sun-x', `${((m.disc.x + 1) * 50).toFixed(2)}%`);
		sky.style.setProperty('--sun-y', `${((1 - m.disc.y) * 50).toFixed(2)}%`);
		if (Math.abs(m.painted - m.journey) > 0.001) {
			m.painted = m.journey;
			sky.style.setProperty('--sky-top', `#${mood.skyTop.getHexString()}`);
			sky.style.setProperty('--sky-middle', `#${mood.skyMiddle.getHexString()}`);
			sky.style.setProperty('--horizon', `#${mood.horizon.getHexString()}`);
		}

		// A device that stays under about 35 frames a second gets fewer pixels.
		m.slow = frameTime > 0.028 && frameTime < 0.5 ? m.slow + 1 : Math.max(0, m.slow - 2);
		if (m.slow === 90) setDpr(1);
	});

	return (
		<>
			<fog ref={fog} attach="fog" args={['#ffe3ab', 24, 330]} />
			<hemisphereLight ref={ambient} intensity={1.7} />
			<directionalLight ref={sun} position={[60, 46, -70]} />
		</>
	);
}

/** The land rises out of the mist once, when the page opens. */
function Rise({ children, onReady }: { children: React.ReactNode; onReady: () => void }) {
	const group = useRef<Group>(null);
	const age = useRef(0);
	useFrame((_, delta) => {
		if (age.current === 0) onReady();
		if (age.current >= 1) return;
		age.current = Math.min(1, age.current + Math.min(delta, 0.05) / 2.4);
		group.current!.position.y = -34 * (1 - age.current) ** 4;
	});
	return <group ref={group} position-y={-34}>{children}</group>;
}

export function World({ quality, sky, onReady }: { quality: Quality; sky: HTMLElement; onReady: () => void }) {
	const mood = useMemo(createMood, []);
	const { cell, trees, water, mist, dpr } = settings[quality];
	return (
		<Canvas
			flat
			dpr={[1, dpr]}
			camera={{ fov: 46, near: 0.5, far: 520 }}
			gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
			resize={{ scroll: false }}
		>
			<Director mood={mood} sky={sky} />
			<Rise onReady={onReady}>
				<Land cell={cell} />
				<Trees count={trees} />
				<Mist mood={mood} count={mist} />
				<SeaScene />
			</Rise>
			<Water mood={mood} segments={water} />
		</Canvas>
	);
}
