import { useFrame } from '@react-three/fiber';
import { use, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, MeshStandardMaterial, ShaderMaterial, Vector3 } from 'three';
import { loadData, loadHeights, loadRelief } from '../assets';
import { addAir, type Air } from '../atmosphere';
import { addRelief } from '../parts/rock';
import { Sky } from '../parts/Sky';
import { Terrain } from '../parts/Terrain';
import type { Settings } from '../settings';
import { placesIn } from '../shots';

/** One unit is ten metres. */
const place = (u: number, v: number, metres: number, out: Vector3) =>
	out.set((u - 0.5) * 804, (metres - 2600) / 10, (v - 0.5) * 890);

const seenFrom = placesIn('ridge');
const SUN = 0.35;
const air: Air = {
	colour: new Color('#b4cbe2'),
	glow: new Color('#fff1d2'),
	sun: new Vector3(Math.sin(SUN), 0.3, -Math.cos(SUN)).normalize(),
	density: 0.0011,
};

function Snowfall({ count }: { count: number }) {
	const time = useMemo(() => ({ value: 0 }), []);
	const geometry = useMemo(() => {
		const positions = new Float32Array(count * 3);
		for (let i = 0; i < positions.length; i++) positions[i] = Math.random();
		return new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3));
	}, [count]);
	const material = useMemo(
		() =>
			new ShaderMaterial({
				transparent: true,
				depthWrite: false,
				uniforms: { time },
				vertexShader: /* glsl */ `
					uniform float time;
					varying float fade;
					void main() {
						// A box of snow that always surrounds the camera.
						vec3 box = vec3(26.0, 16.0, 26.0);
						vec3 p = position * box;
						p += vec3(time * 2.6 + sin(time + position.y * 30.0) * 0.4, -time * (1.1 + position.x), time * 0.7);
						p = mod(p - cameraPosition, box) - box * 0.5;
						vec4 seen = viewMatrix * vec4(p + cameraPosition, 1.0);
						gl_Position = projectionMatrix * seen;
						gl_PointSize = clamp((26.0 + position.z * 34.0) / -seen.z, 1.0, 22.0);
						fade = smoothstep(13.0, 6.0, -seen.z) * smoothstep(0.4, 1.6, -seen.z);
					}`,
				fragmentShader: /* glsl */ `
					varying float fade;
					void main() {
						float edge = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
						gl_FragColor = vec4(1.0, 1.0, 1.0, edge * fade * 0.8);
					}`,
			}),
		[time],
	);
	useFrame((_, delta) => {
		time.value += Math.min(delta, 0.1);
	});
	return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export function Ridge({ settings }: { settings: Settings }) {
	const heights = use(loadHeights('ridge'));
	const rock = use(loadRelief('rock-detail.webp'));
	const light = use(loadData('ridge-light.webp'));
	const scratch = useMemo(() => new Vector3(), []);
	const material = useMemo(() => {
		const m = new MeshStandardMaterial({ roughness: 0.82 });
		addAir(m, air, (shader) =>
			addRelief(
				shader,
				rock,
				light,
				`vec3 cliff = vec3(0.24, 0.225, 0.215) * (0.2 + broad * 0.8 + middle * 0.8 + fine * 0.5);
				vec3 snow = vec3(0.86, 0.9, 0.95) * (0.93 + middle * 0.1);
				// Snow rests where it is flat enough, and in cracks on the steeper rock.
				float rest = facing.y + (0.5 - broad) * 0.34 + (0.5 - middle) * 0.5 + (0.5 - fine) * 0.4;
				float cover = smoothstep(0.52, 0.62, rest);
				relief *= mix(1.0, 0.22, cover);
				diffuseColor.rgb = mix(cliff, snow, cover);`,
			),
		);
		return m;
	}, [rock, light]);

	return (
		<>
			<Sky file="sky-snow.webp" sunAt={0.64} azimuth={SUN} horizon={air.colour} />
			<hemisphereLight args={['#a9c8f2', '#8fa3bd', 1.7]} />
			<directionalLight position={[88, 40, -22]} color="#ffdfb4" intensity={4.4} />
			<Terrain heights={heights} step={settings.ridgeStep} place={place} material={material} scratch={scratch} seenFrom={seenFrom} reach={230} />
			<Snowfall count={settings.snow} />
		</>
	);
}
