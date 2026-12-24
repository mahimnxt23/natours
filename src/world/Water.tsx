import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { MeshStandardMaterial, PlaneGeometry } from 'three';
import type { Mood } from './mood';

const waves = /* glsl */ `
	vec3 transformed = position;
	float open = smoothstep(-90.0, -190.0, position.z);
	float swell = mix(0.10, 0.75, open);
	transformed.y += swell * (
		sin(position.x * 0.32 + uTime * 0.9) * 0.55 +
		sin(position.z * 0.41 - uTime * 1.1 + position.x * 0.12) * 0.6 +
		sin((position.x + position.z) * 0.83 + uTime * 1.7) * 0.28
	);
`;

export function Water({ mood, segments }: { mood: Mood; segments: number }) {
	const time = useMemo(() => ({ value: 0 }), []);
	const geometry = useMemo(
		() => new PlaneGeometry(520, 620, segments, segments).rotateX(-Math.PI / 2).translate(0, 0, -215),
		[segments],
	);
	const material = useMemo(() => {
		const m = new MeshStandardMaterial({ flatShading: true, roughness: 0.46, metalness: 0 });
		m.onBeforeCompile = (shader) => {
			shader.uniforms.uTime = time;
			shader.vertexShader =
				'uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', waves);
		};
		return m;
	}, [time]);

	useFrame((_, delta) => {
		time.value += Math.min(delta, 0.1);
		material.color.copy(mood.water);
	});

	return <mesh geometry={geometry} material={material} />;
}
