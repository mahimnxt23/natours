import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Color, Group, Vector3 } from 'three';
import type { Air } from '../atmosphere';
import { Gulls } from '../parts/Gulls';
import { Model } from '../parts/Model';
import { Sky } from '../parts/Sky';
import { Water } from '../parts/Water';
import type { Settings } from '../settings';

/** One unit is one metre. */
const SUN = 0.2;
export const seaAir: Air = {
	colour: new Color('#b59a98'),
	glow: new Color('#ffc27a'),
	sun: new Vector3(Math.sin(SUN), 0.075, -Math.cos(SUN)).normalize(),
	density: 0.00085,
};
const water = new Color('#10222c');
const sunlight = new Color('#ffb066');

function Ship() {
	const ship = useRef<Group>(null);
	useFrame(({ clock }) => {
		const t = clock.elapsedTime;
		ship.current!.position.set(13 + Math.sin(t * 0.03) * 2, -0.5 + Math.sin(t * 0.55) * 0.35, -46);
		ship.current!.rotation.set(Math.sin(t * 0.5) * 0.018, -0.95, Math.sin(t * 0.42 + 1) * 0.03);
	});
	return (
		<group ref={ship}>
			<Model file="ship.glb" air={seaAir} />
		</group>
	);
}

export function Sea({ settings }: { settings: Settings }) {
	return (
		<>
			<Sky file="sky-sea.webp" sunAt={0.635} azimuth={SUN} horizon={seaAir.colour} />
			<hemisphereLight args={['#c4b8dc', '#3d3a44', 1.5]} />
			<directionalLight position={[40, 26, -70]} color="#ffb37a" intensity={4.2} />
			<directionalLight position={[-30, 30, 60]} color="#a9a4d8" intensity={0.9} />
			<Ship />
			<Model file="cliff.glb" air={seaAir} position={[74, -3, -92]} rotation-y={-0.55} scale={[2.3, 3.6, 2.6]} />
			<Model file="cliff.glb" air={seaAir} position={[-132, -5, -165]} rotation-y={0.75} scale={[2.6, 3.8, 3]} />
			<Model file="rocks.glb" air={seaAir} position={[-84, -4, -150]} rotation-y={1.1} scale={[13, 15, 13]} />
			<Model file="rocks.glb" air={seaAir} position={[-62, -3, -138]} rotation-y={3.6} scale={7} />
			<Model file="rocks.glb" air={seaAir} position={[24, -1.2, 26]} rotation-y={0.6} scale={3.4} />
			<Model file="rocks.glb" air={seaAir} position={[45, -1.6, -12]} rotation-y={2.4} scale={5} />
			<Water size={6000} colour={water} sunColour={sunlight} air={seaAir} detail={2.6} roughness={3.4} speed={0.7} mirror={settings.mirror} />
			<Gulls count={11} centre={[12, 13, -22]} radius={17} size={1.25} air={seaAir} />
		</>
	);
}
