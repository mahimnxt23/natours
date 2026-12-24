import type { Quality } from '../lib/quality';

export interface Settings {
	/** Large textures. */
	sharp: boolean;
	valleyStep: number;
	ridgeStep: number;
	trees: number;
	/** Trees standing around each measured one. */
	treeCopies: number;
	/** Size of the water reflection in pixels. */
	mirror: number;
	snow: number;
	pixelRatio: number;
}

export const settings: Record<Quality, Settings> = {
	high: { sharp: true, valleyStep: 1, ridgeStep: 1, trees: 15000, treeCopies: 3, mirror: 768, snow: 5000, pixelRatio: 1.75 },
	low: { sharp: false, valleyStep: 3, ridgeStep: 2, trees: 6000, treeCopies: 2, mirror: 384, snow: 1600, pixelRatio: 1.25 },
};
