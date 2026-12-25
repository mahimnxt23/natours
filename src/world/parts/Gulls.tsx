import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { addAir, type Air } from '../atmosphere';

const white = new Color('#f3f1ec');
const grey = new Color('#9ba3a9');
const black = new Color('#22242a');
const beak = new Color('#d9a13a');

/** One gull, about 1.3 m across: a smooth body, bent tapering wings and a fan tail. */
function buildGull(): BufferGeometry {
	const positions: number[] = [];
	const colours: number[] = [];
	const indices: number[] = [];
	const add = (x: number, y: number, z: number, colour: Color) => {
		positions.push(x, y, z);
		colours.push(colour.r, colour.g, colour.b);
		return positions.length / 3 - 1;
	};

	// Body, from beak (front, -z) to tail.
	const rings = [
		[-0.33, 0.004, beak], [-0.27, 0.018, beak], [-0.25, 0.036, white], [-0.2, 0.046, white], [-0.14, 0.05, white],
		[-0.05, 0.068, white], [0.06, 0.066, white], [0.16, 0.044, white], [0.25, 0.02, white],
	] as const;
	const sides = 10;
	const first = rings.map(([z, radius, colour]) => {
		const start = positions.length / 3;
		for (let s = 0; s < sides; s++) {
			const angle = (s / sides) * Math.PI * 2;
			add(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.92, z, colour);
		}
		return start;
	});
	for (let r = 0; r < rings.length - 1; r++) {
		for (let s = 0; s < sides; s++) {
			const [a, b] = [first[r] + s, first[r] + ((s + 1) % sides)];
			const [c, d] = [first[r + 1] + s, first[r + 1] + ((s + 1) % sides)];
			indices.push(a, c, b, b, c, d);
		}
	}

	// Wings: distance out, front edge, back edge.
	const spans = [
		[0.04, -0.1, 0.1], [0.14, -0.13, 0.09], [0.26, -0.15, 0.055], [0.38, -0.12, 0.05], [0.5, -0.06, 0.06], [0.6, 0.01, 0.075], [0.68, 0.08, 0.1],
	];
	for (const side of [-1, 1]) {
		const start = positions.length / 3;
		spans.forEach(([x, front, back], i) => {
			const colour = i >= spans.length - 2 ? black : grey;
			add(x * side, 0.03, front, i >= spans.length - 1 ? black : white);
			add(x * side, 0.045, front * 0.6 + back * 0.4, colour);
			add(x * side, 0.03, back, i >= spans.length - 2 ? black : white);
		});
		for (let i = 0; i < spans.length - 1; i++) {
			for (let j = 0; j < 2; j++) {
				const a = start + i * 3 + j;
				indices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
			}
		}
	}

	const [t, l, m, r] = [add(0, 0.012, 0.17, white), add(-0.075, 0.01, 0.35, white), add(0, 0.012, 0.37, white), add(0.075, 0.01, 0.35, white)];
	indices.push(t, l, m, t, m, r);

	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
	geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
	geometry.setIndex(indices);
	geometry.computeVertexNormals();
	return geometry;
}

interface Props {
	count: number;
	centre: [number, number, number];
	radius: number;
	size: number;
	air: Air;
}

/** Gulls circling on the wind: mostly gliding, with short bursts of wing beats. */
export function Gulls({ count, centre, radius, size, air }: Props) {
	const mesh = useRef<InstancedMesh>(null);
	const geometry = useMemo(buildGull, []);
	const time = useMemo(() => ({ value: 0 }), []);
	const bird = useMemo(() => new Object3D(), []);
	const material = useMemo(() => {
		const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: DoubleSide });
		addAir(m, air, (shader) => {
			shader.uniforms.time = time;
			shader.vertexShader = 'uniform float time;\n' + shader.vertexShader.replace(
				'#include <begin_vertex>',
				`#include <begin_vertex>
				float own = float(gl_InstanceID) * 1.7;
				float effort = smoothstep(0.15, 0.7, sin(time * 0.55 + own * 2.3));
				float beat = sin(time * 9.0 + own) * effort + 0.12;
				float inner = min(abs(position.x), 0.26);
				float outer = max(abs(position.x) - 0.26, 0.0);
				float late = sin(time * 9.0 + own - 0.9) * effort - 0.18;
				transformed.y += inner * (0.35 + beat * 0.75) + outer * (late * 0.95);
				transformed.x *= 1.0 - 0.1 * abs(beat);`,
			);
		});
		return m;
	}, [air, time]);

	useFrame((_, delta) => {
		time.value += Math.min(delta, 0.1);
		for (let i = 0; i < count; i++) {
			const way = i % 3 ? 1 : -1;
			const own = radius * (0.45 + ((i * 0.37) % 1) * 0.75);
			const t = time.value * (4.6 / own) * way + i * 2.4;
			bird.position.set(
				centre[0] + Math.cos(t) * own * 1.35,
				centre[1] + Math.sin(t * 1.7 + i) * radius * 0.13 + ((i * 0.61) % 1) * radius * 0.45,
				centre[2] + Math.sin(t) * own,
			);
			bird.rotation.set(0, -t + (way > 0 ? Math.PI : 0), 0, 'YXZ');
			bird.rotation.z = way * 0.42;
			bird.scale.setScalar(size * (0.9 + ((i * 0.53) % 1) * 0.25));
			bird.updateMatrix();
			mesh.current!.setMatrixAt(i, bird.matrix);
		}
		mesh.current!.instanceMatrix.needsUpdate = true;
	});

	return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}
