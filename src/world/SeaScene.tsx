import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, DoubleSide, Group, IcosahedronGeometry, TorusGeometry, Vector3 } from 'three';
import { random } from './landscape';

/** Pushes shared corners by the same amount, so the rock stays closed. */
function roughen(geometry: BufferGeometry, amount: number, seed: number): BufferGeometry {
	const flat = geometry.index ? geometry.toNonIndexed() : geometry;
	const position = flat.getAttribute('position');
	const point = new Vector3();
	for (let i = 0; i < position.count; i++) {
		point.fromBufferAttribute(position, i);
		const key = Math.round(point.x * 50) * 73856093 ^ Math.round(point.y * 50) * 19349663 ^ Math.round(point.z * 50) * 83492791;
		const rand = random(key + seed);
		point.x += (rand() - 0.5) * amount;
		point.y += (rand() - 0.5) * amount;
		point.z += (rand() - 0.5) * amount;
		position.setXYZ(i, point.x, point.y, point.z);
	}
	flat.computeVertexNormals();
	return flat;
}

function buildArch(): BufferGeometry {
	const arch = new TorusGeometry(16, 4.4, 7, 22, Math.PI);
	const position = arch.getAttribute('position');
	for (let i = 0; i < position.count; i++) {
		const y = position.getY(i);
		// Wide feet, thinner crown, longer on the landward side.
		const spread = 1 + Math.max(0, 1 - y / 12) * 0.3;
		const x = position.getX(i);
		position.setXYZ(i, x * spread * (x < 0 ? 1 : 1.12), y * 1.15 - 2, position.getZ(i) * (1.3 + spread * 0.4));
	}
	return roughen(arch, 2.4, 3);
}

const stacks = [
	{ at: [-27, 1, -243], size: [8, 13, 7] },
	{ at: [-41, 0, -236], size: [10, 7, 8] },
	{ at: [46, 0, -262], size: [6, 17, 6] },
	{ at: [55, 0, -255], size: [5, 8, 5] },
	{ at: [4, -0.6, -212], size: [2.6, 1.7, 2.2] },
	{ at: [22, -0.5, -214], size: [3.4, 2.1, 3] },
	{ at: [-15, -0.6, -205], size: [2.8, 1.8, 2.4] },
] as const;

function Boat() {
	const boat = useRef<Group>(null);
	const { hull, sail } = useMemo(() => {
		const shape = (points: number[]) => {
			const geometry = new BufferGeometry();
			geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
			geometry.computeVertexNormals();
			return geometry;
		};
		const [bow, left, right, keel] = [[2.6, 0.7, 0], [-1.8, 0.6, 0.8], [-1.8, 0.6, -0.8], [-1.1, -0.5, 0]];
		return {
			hull: shape([bow, left, keel, bow, keel, right, left, right, keel, bow, right, left].flat()),
			sail: shape([0.2, 1, 0, 0.2, 6, 0, -2, 1.3, 0.5, 0.5, 1, 0, 2.3, 1, -0.3, 0.4, 5, 0]),
		};
	}, []);
	useFrame(({ clock }) => {
		const t = clock.elapsedTime;
		boat.current!.position.set(1 + Math.sin(t * 0.05) * 3, 0.35 + Math.sin(t * 1.1) * 0.25, -207);
		boat.current!.rotation.set(Math.sin(t * 0.9) * 0.05, 0.5, Math.sin(t * 1.1 + 1) * 0.05);
	});
	return (
		<group ref={boat} scale={1.05}>
			<mesh geometry={hull}><meshLambertMaterial color="#5a2f2b" side={DoubleSide} /></mesh>
			<mesh geometry={sail}><meshLambertMaterial color="#fff3d6" emissive="#c9743a" emissiveIntensity={0.55} side={DoubleSide} /></mesh>
		</group>
	);
}

function Birds({ count }: { count: number }) {
	const flock = useRef<Group>(null);
	const wing = useMemo(() => {
		const geometry = new BufferGeometry();
		geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -0.22, 0, 0, 0.22, 1.25, 0.1, 0.12]), 3));
		geometry.computeVertexNormals();
		return geometry;
	}, []);
	useFrame(({ clock }) => {
		flock.current!.children.forEach((bird, i) => {
			const t = clock.elapsedTime * 0.16 + i * 0.42;
			bird.position.set(13 + Math.cos(t) * (17 + i * 1.7), 25 + Math.sin(t * 2.3 + i) * 2.5 + i * 0.5, -228 + Math.sin(t) * 13);
			bird.rotation.y = -t;
			const flap = Math.sin(clock.elapsedTime * 6 + i * 2) * 0.5 + 0.15;
			bird.children[0].rotation.z = flap;
			bird.children[1].rotation.z = Math.PI - flap;
		});
	});
	return (
		<group ref={flock}>
			{Array.from({ length: count }, (_, i) => (
				<group key={i}>
					<mesh geometry={wing}><meshBasicMaterial color="#4a2430" side={DoubleSide} /></mesh>
					<mesh geometry={wing}><meshBasicMaterial color="#5a2c34" side={DoubleSide} /></mesh>
				</group>
			))}
		</group>
	);
}

export function SeaScene() {
	const arch = useMemo(buildArch, []);
	const rock = useMemo(() => roughen(new IcosahedronGeometry(1, 2), 0.24, 11), []);
	return (
		<group>
			<mesh geometry={arch} position={[13, 0, -234]} rotation-y={-0.28}>
				<meshLambertMaterial color="#a8625a" />
			</mesh>
			{stacks.map(({ at, size }, i) => (
				<mesh key={i} geometry={rock} position={[...at]} scale={[...size]} rotation-y={i * 1.3}>
					<meshLambertMaterial color={i % 2 ? '#8f5058' : '#a0605a'} />
				</mesh>
			))}
			<Boat />
			<Birds count={6} />
		</group>
	);
}
