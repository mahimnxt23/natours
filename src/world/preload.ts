import { loadData, loadHeights, loadModel, loadPicture, loadRelief, loadTrees } from './assets';
import type { Settings } from './settings';
import type { StageName } from './shots';

type Files = [load: () => Promise<unknown>, weight: number, stages: StageName[]][];

/** Asks for every file a page needs at once instead of one after the other. Weights are rough sizes in kilobytes. */
export function preloadWorld({ sharp }: Settings, stages: StageName[], onProgress: (value: number) => void): void {
	const all: Files = [
		[() => loadHeights('valley'), 443, ['valley']],
		[() => loadPicture(sharp ? 'valley-colour.webp' : 'valley-colour-small.webp'), sharp ? 1112 : 550, ['valley']],
		[() => loadPicture(sharp ? 'firs.webp' : 'firs-small.webp'), 220, ['valley']],
		[() => loadPicture('sky-valley.webp'), 100, ['valley']],
		[() => loadData('valley-light.webp'), 110, ['valley']],
		[() => loadRelief('rock-detail.webp'), 125, ['valley', 'ridge']],
		[() => loadData('water-normals.webp'), 120, ['valley', 'sea']],
		[() => loadTrees(), 90, ['valley']],
		[() => loadPicture('sky-sea.webp'), 60, ['sea']],
		[() => loadModel('ship.glb'), 1237, ['sea']],
		[() => loadModel('cliff.glb'), 390, ['sea']],
		[() => loadModel('rocks.glb'), 557, ['sea']],
		[() => loadPicture('photo-forest.webp'), 440, ['forest']],
		[() => loadData('photo-forest-depth.webp'), 10, ['forest']],
		[() => loadPicture('sky-snow.webp'), 60, ['ridge']],
		[() => loadHeights('ridge'), 488, ['ridge']],
		[() => loadData('ridge-light.webp'), 160, ['ridge']],
	];
	const files = all.filter(([, , needed]) => needed.some((stage) => stages.includes(stage)));
	const total = files.reduce((sum, [, weight]) => sum + weight, 0);
	let done = 0;
	for (const [load, weight] of files) {
		// A file that fails is reported by the scene that needs it.
		load().then(() => onProgress((done += weight) / total), () => {});
	}
}
