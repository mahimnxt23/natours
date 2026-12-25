import { loadData, loadHeights, loadModel, loadPicture, loadRelief, loadTrees } from './assets';
import type { Settings } from './settings';

/** Asks for every file at once instead of one after the other. Weights are rough sizes in kilobytes. */
export function preloadWorld({ sharp }: Settings, onProgress: (value: number) => void): void {
	const files: [Promise<unknown>, number][] = [
		[loadHeights('valley'), 443],
		[loadPicture(sharp ? 'valley-colour.webp' : 'valley-colour-small.webp'), sharp ? 1112 : 550],
		[loadPicture(sharp ? 'firs.webp' : 'firs-small.webp'), 220],
		[loadPicture('sky-valley.webp'), 100],
		[loadData('valley-light.webp'), 110],
		[loadRelief('rock-detail.webp'), 125],
		[loadData('water-normals.webp'), 120],
		[loadTrees(), 90],
		[loadPicture('sky-sea.webp'), 60],
		[loadModel('ship.glb'), 1237],
		[loadModel('cliff.glb'), 390],
		[loadModel('rocks.glb'), 557],
		[loadPicture('photo-forest.webp'), 440],
		[loadData('photo-forest-depth.webp'), 10],
		[loadPicture('sky-snow.webp'), 60],
		[loadHeights('ridge'), 488],
		[loadData('ridge-light.webp'), 160],
	];
	const total = files.reduce((sum, [, weight]) => sum + weight, 0);
	let done = 0;
	for (const [file, weight] of files) {
		// A file that fails is reported by the scene that needs it.
		file.then(() => onProgress((done += weight) / total), () => {});
	}
}
