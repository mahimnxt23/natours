/** The shape of the land. Pure maths, so trees, camera and tests agree on it. */

function hash(x: number, z: number): number {
	const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
	return s - Math.floor(s);
}

function noise(x: number, z: number): number {
	const xi = Math.floor(x);
	const zi = Math.floor(z);
	const u = smooth(x - xi);
	const v = smooth(z - zi);
	const near = lerp(hash(xi, zi), hash(xi + 1, zi), u);
	const far = lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u);
	return lerp(near, far, v);
}

function ridges(x: number, z: number): number {
	let sum = 0;
	let amplitude = 0.55;
	for (let octave = 0; octave < 4; octave++) {
		const n = 1 - Math.abs(noise(x, z) * 2 - 1);
		sum += n * n * amplitude;
		amplitude *= 0.45;
		x = x * 2.1 + 17.3;
		z = z * 2.1 + 5.9;
	}
	return sum;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (from: number, to: number, value: number) =>
	smooth(Math.min(1, Math.max(0, (value - from) / (to - from))));

export const bounds = { x: 150, near: 95, far: -190 };

export function riverX(z: number): number {
	return 15 * Math.sin(z * 0.026) + 5 * Math.sin(z * 0.06 + 1);
}

/** Height above water, which sits at 0. */
export function landHeight(x: number, z: number): number {
	const fromRiver = Math.abs(x - riverX(z));
	const bank = lerp(-2.5, 1.2, smoothstep(5, 12, fromRiver));
	const meadow = smoothstep(9, 20, fromRiver) * noise(x * 0.09, z * 0.09) * 3;
	const mountains = smoothstep(14, 72, fromRiver) * (8 + 62 * ridges(x * 0.017 + 3, z * 0.017));
	const inland = bank + meadow + mountains;
	return lerp(inland, -7, smoothstep(-112, -168, z + noise(x * 0.05, 4) * 26));
}

/** Small repeatable random number generator, so the world is the same on every visit. */
export function random(seed: number): () => number {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
