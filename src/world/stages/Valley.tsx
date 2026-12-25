import { use, useMemo } from 'react';
import { Color, MeshStandardMaterial, Vector3 } from 'three';
import { loadData, loadHeights, loadPicture, loadRelief } from '../assets';
import { addAir, type Air } from '../atmosphere';
import { addRelief } from '../parts/rock';
import { Forest } from '../parts/Forest';
import { Gulls } from '../parts/Gulls';
import { Sky } from '../parts/Sky';
import { Terrain } from '../parts/Terrain';
import { Water } from '../parts/Water';
import type { Settings } from '../settings';
import { placesIn } from '../shots';

/** One unit is ten metres. The lake fills the valley up to 1235 m. */
const LAKE = 1235;
export const placeInValley = (u: number, v: number, metres: number, out: Vector3) =>
	out.set((v - 0.5) * 835, (metres - LAKE) / 10, -u * 1541);

/** Late afternoon: the sun stands to the right, a little behind the visitor. */
const SUN = 2.05;
export const valleyAir: Air = {
	colour: new Color('#a9bccb'),
	glow: new Color('#e9dcc6'),
	sun: new Vector3(Math.sin(SUN), 0.577, -Math.cos(SUN)).normalize(),
	density: 0.00075,
};
const seenFrom = placesIn('valley');
const water = new Color('#123a38');
const sunlight = new Color('#4a4a40');

export function Valley({ settings }: { settings: Settings }) {
	const heights = use(loadHeights('valley'));
	const colour = use(loadPicture(settings.sharp ? 'valley-colour.webp' : 'valley-colour-small.webp'));
	const rock = use(loadRelief('rock-detail.webp'));
	const light = use(loadData('valley-light.webp'));
	const scratch = useMemo(() => new Vector3(), []);
	const material = useMemo(() => {
		const m = new MeshStandardMaterial({ map: colour, roughness: 0.95 });
		addAir(m, valleyAir, (shader) =>
			addRelief(
				shader,
				rock,
				light,
				`// The aerial photo is stretched on cliffs, so they get granite with dark water stains.
				float stain = smoothstep(0.42, 0.62, texture2D(rock, vec2(vPlace.x + vPlace.z, vPlace.y * 0.07) * 0.05).r);
				vec3 granite = mix(vec3(0.45, 0.43, 0.405), vec3(0.25, 0.25, 0.25), stain) * (0.3 + broad * 0.75 + middle * 0.6);
				diffuseColor.rgb = mix(diffuseColor.rgb * (0.4 + middle * 0.5 + fine * 0.35), granite, steep * 0.8);
				// Forest floor under the trees, and wet stones along the water line.
				float low = (1.0 - steep) * smoothstep(38.0, 12.0, vPlace.y);
				diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.095, 0.045) * (0.5 + middle + fine * 0.6), low * 0.75);
				diffuseColor.rgb *= mix(0.4, 1.0, smoothstep(0.0, 0.6, vPlace.y));
				relief = 0.6;`,
			),
		);
		return m;
	}, [colour, rock, light]);

	return (
		<>
			<Sky file="sky-valley.webp" sunAt={0.585} azimuth={SUN} horizon={valleyAir.colour} />
			<hemisphereLight args={['#bcd3ee', '#5f6350', 1.5]} />
			<directionalLight position={valleyAir.sun.clone().multiplyScalar(100)} color="#ffd9a6" intensity={5.2} />
			<Terrain heights={heights} step={settings.valleyStep} place={placeInValley} material={material} scratch={scratch} seenFrom={seenFrom} reach={280} />
			<Forest heights={heights} count={settings.trees} copies={settings.treeCopies} sharp={settings.sharp} />
			<Water size={3400} centre={[0, 0, -900]} colour={water} sunColour={sunlight} air={valleyAir} detail={4} roughness={0.3} speed={0.25} mirror={settings.mirror} />
			<Gulls count={5} centre={[62, 17, -345]} radius={16} size={1.1} air={valleyAir} />
		</>
	);
}
