import { useFrame, useThree } from '@react-three/fiber';
import { use, useEffect, useMemo } from 'react';
import { PlaneGeometry, Vector3, type Color } from 'three';
import { Water as WaterMesh } from 'three/addons/objects/Water.js';
import { loadData } from '../assets';
import type { Air } from '../atmosphere';

interface Props {
	size: number;
	centre?: [number, number, number];
	colour: Color;
	sunColour: Color;
	air: Air;
	/** Larger means smaller ripples. */
	detail: number;
	roughness: number;
	speed: number;
	mirror: number;
}

/** Water with real reflections of the scene, moved by wind waves. */
export function Water({ size, centre = [0, 0, 0], colour, sunColour, air, detail, roughness, speed, mirror }: Props) {
	const normals = use(loadData('water-normals.webp'));
	const gl = useThree((state) => state.gl);
	const water = useMemo(() => {
		const mesh = new WaterMesh(new PlaneGeometry(size, size), {
			textureWidth: mirror,
			textureHeight: mirror,
			waterNormals: normals,
			sunDirection: new Vector3().copy(air.sun),
			sunColor: sunColour,
			waterColor: colour,
			distortionScale: roughness,
		});
		mesh.rotation.x = -Math.PI / 2;
		mesh.material.uniforms.size.value = detail;
		// Far water fades into the same air as the land.
		mesh.material.uniforms.airColour = { value: air.colour };
		mesh.material.uniforms.airGlow = { value: air.glow };
		mesh.material.uniforms.airDensity = { value: air.density };
		mesh.material.fragmentShader = mesh.material.fragmentShader
			.replace('void main() {', 'uniform vec3 airColour, airGlow;\nuniform float airDensity;\nvoid main() {')
			.replace(
				'#include <tonemapping_fragment>',
				`vec3 ray = worldPosition.xyz - eye;
				float away = length(ray);
				float towardsSun = pow(max(dot(ray / away, sunDirection), 0.0), 5.0);
				gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(airColour, airGlow, towardsSun), 1.0 - exp(-away * airDensity));
				#include <tonemapping_fragment>`,
			);
		return mesh;
	}, [normals, size, colour, sunColour, air, detail, roughness, mirror]);

	useEffect(() => () => {
		water.geometry.dispose();
		water.material.dispose();
	}, [water, gl]);

	useFrame((_, delta) => {
		water.material.uniforms.time.value += Math.min(delta, 0.1) * speed;
	});

	return <primitive object={water} position={centre} />;
}
