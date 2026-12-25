import { DataTexture, ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import info from '../../public/worlds/terrain.json';

export interface Heights {
	columns: number;
	rows: number;
	/** Metres above sea level. */
	metres: Float32Array;
	width: number;
	depth: number;
}

const cache = new Map<string, Promise<unknown>>();

const failed = new Set<string>();

function once<T>(key: string, load: () => Promise<T>): Promise<T> {
	if (!cache.has(key)) {
		const file = load();
		file.catch(() => failed.add(key));
		cache.set(key, file);
	}
	return cache.get(key) as Promise<T>;
}

/** Files that failed are asked for again. Only between two worlds: a running one would try without end. */
export function forgetFailures(): void {
	failed.forEach((key) => cache.delete(key));
	failed.clear();
}

const path = (file: string) => `/worlds/${file}`;

export const loadPicture = (file: string): Promise<Texture> =>
	once(file, async () => {
		const texture = await new TextureLoader().loadAsync(path(file));
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 8;
		return texture;
	});

/** For textures that hold numbers, not colours. They repeat. */
export const loadData = (file: string): Promise<Texture> =>
	once(file, async () => {
		const texture = await new TextureLoader().loadAsync(path(file));
		texture.colorSpace = LinearSRGBColorSpace;
		texture.wrapS = texture.wrapT = RepeatWrapping;
		texture.anisotropy = 8;
		return texture;
	});

/** A grey picture of rock as numbers: height in red, slopes along both sides in green and blue. */
export const loadRelief = (file: string): Promise<Texture> =>
	once(`${file}-relief`, async () => {
		const image = await new ImageBitmapLoader().setOptions({ colorSpaceConversion: 'none' }).loadAsync(path(file));
		const { width, height } = image;
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext('2d', { willReadFrequently: true })!;
		context.drawImage(image, 0, 0);
		const pixels = context.getImageData(0, 0, width, height).data;
		const at = (x: number, y: number) => pixels[(((y + height) % height) * width + ((x + width) % width)) * 4];
		const data = new Uint8Array(width * height * 4);
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				const i = (y * width + x) * 4;
				data[i] = at(x, y);
				data[i + 1] = Math.min(255, Math.max(0, 128 + (at(x + 1, y) - at(x - 1, y)) * 1.25));
				data[i + 2] = Math.min(255, Math.max(0, 128 + (at(x, y + 1) - at(x, y - 1)) * 1.25));
				data[i + 3] = 255;
			}
		}
		const texture = new DataTexture(data, width, height);
		texture.wrapS = texture.wrapT = RepeatWrapping;
		texture.minFilter = LinearMipmapLinearFilter;
		texture.magFilter = LinearFilter;
		texture.generateMipmaps = true;
		texture.anisotropy = 2;
		texture.needsUpdate = true;
		return texture;
	});

export const loadModel = (file: string): Promise<GLTF> =>
	once(file, () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(path(file)));

export const loadTrees = (): Promise<Uint16Array> =>
	once('trees', async () => new Uint16Array(await (await fetch(path('valley-trees.bin'))).arrayBuffer()));

export const loadHeights = (name: keyof typeof info): Promise<Heights> =>
	once(`${name}-height`, async () => {
		const image = await new ImageBitmapLoader()
			.setOptions({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
			.loadAsync(path(`${name}-height.webp`));
		const canvas = document.createElement('canvas');
		canvas.width = image.width;
		canvas.height = image.height;
		const context = canvas.getContext('2d', { willReadFrequently: true })!;
		context.drawImage(image, 0, 0);
		const { data } = context.getImageData(0, 0, image.width, image.height);
		const { low, high, width, depth } = info[name];
		const metres = new Float32Array(image.width * image.height);
		for (let i = 0; i < metres.length; i++) {
			metres[i] = low + ((data[i * 4] * 256 + data[i * 4 + 1]) / 16383) * (high - low);
		}
		return { columns: image.width, rows: image.height, metres, width, depth };
	});

export function sampleHeight({ columns, rows, metres }: Heights, u: number, v: number): number {
	const c = Math.min(columns - 1, Math.max(0, Math.round(u * columns)));
	const r = Math.min(rows - 1, Math.max(0, Math.round(v * rows)));
	return metres[r * columns + c];
}
