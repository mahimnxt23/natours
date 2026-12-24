import { Color, MathUtils, Vector3 } from 'three';

interface Shot {
	/** Where the camera is and what it looks at. */
	at: [number, number, number];
	look: [number, number, number];
	/** Where to look instead on a tall phone screen. */
	lookTall?: [number, number, number];
	skyTop: string;
	skyMiddle: string;
	horizon: string;
	sun: string;
	sunPower: number;
	shade: string;
	water: string;
	fogFar: number;
}

/** One shot per section, in page order. */
export const shots: Shot[] = [
	{
		at: [3, 27, 94], look: [1, 24, 0],
		skyTop: '#14535c', skyMiddle: '#4f9a96', horizon: '#ffe3ab',
		sun: '#ffd48a', sunPower: 3.2, shade: '#5d9ba0', water: '#2f8488', fogFar: 330,
	},
	{
		at: [8, 13, 38], look: [2, 9, -30],
		skyTop: '#2b7f86', skyMiddle: '#7fc0ae', horizon: '#fff0c8',
		sun: '#ffe2a6', sunPower: 3.2, shade: '#7fb3ae', water: '#3a9a98', fogFar: 300,
	},
	{
		at: [-11, 9, -30], look: [-6, 7, -110],
		skyTop: '#3b98a0', skyMiddle: '#9ad4bd', horizon: '#f6f3cd',
		sun: '#fff0c4', sunPower: 3.3, shade: '#8fc0b0', water: '#41a8a2', fogFar: 290,
	},
	{
		at: [-4, 4.5, -172], look: [-9, 8, -232], lookTall: [12, -6, -232],
		skyTop: '#a8452f', skyMiddle: '#ff8a3c', horizon: '#ffd069',
		sun: '#ff9d4a', sunPower: 3.4, shade: '#7a4f7c', water: '#5a5fd0', fogFar: 330,
	},
];

/** Direction towards the visible sun. It lines up with the opening of the sea arch. */
export const sunDirection = new Vector3(0.28, 0.075, -1).normalize();

/** The land is lit by a higher sun, or the whole valley would be in shadow. */
export const landSunDirection = new Vector3(0.36, 0.34, -1).normalize();

type ColourKey = 'skyTop' | 'skyMiddle' | 'horizon' | 'sun' | 'shade' | 'water';
const colourKeys: ColourKey[] = ['skyTop', 'skyMiddle', 'horizon', 'sun', 'shade', 'water'];
const colours = shots.map((shot) =>
	Object.fromEntries(colourKeys.map((key) => [key, new Color(shot[key])])) as Record<ColourKey, Color>,
);

export type Mood = Record<ColourKey, Color> & { sunPower: number; fogFar: number };

export function createMood(): Mood {
	return { ...(Object.fromEntries(colourKeys.map((k) => [k, new Color()])) as Record<ColourKey, Color>), sunPower: 0, fogFar: 0 };
}

export function setMood(mood: Mood, journey: number): void {
	const from = Math.min(Math.floor(journey), shots.length - 1);
	const to = Math.min(from + 1, shots.length - 1);
	const t = journey - from;
	for (const key of colourKeys) mood[key].lerpColors(colours[from][key], colours[to][key], t);
	mood.sunPower = MathUtils.lerp(shots[from].sunPower, shots[to].sunPower, t);
	mood.fogFar = MathUtils.lerp(shots[from].fogFar, shots[to].fogFar, t);
}
