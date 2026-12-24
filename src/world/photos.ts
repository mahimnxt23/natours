/** Photographs that open as worlds of their own, with a measured depth for every pixel. */
export interface PhotoScene {
	file: string;
	/** Width divided by height. */
	shape: number;
	/** The depth that stays still while everything else moves, 0 far to 1 near. */
	focus: number;
	/** Point the camera moves towards, from the left and from the top. */
	towards: [number, number];
	/** Water between these heights (from the top), at depths between these values. */
	water?: { top: number; bottom: number; far: number; near: number };
	haze: [number, number, number];
	hazeAmount: number;
}

export const photoScenes = {
	river: { file: 'photo-river', shape: 1.5, focus: 0.3, towards: [0.5, 0.72], water: { top: 0.77, bottom: 1, far: 0.02, near: 0.62 }, haze: [0.85, 0.9, 0.93], hazeAmount: 0.16 },
	road: { file: 'photo-road', shape: 1.506, focus: 0.42, towards: [0.66, 0.6], haze: [1, 0.8, 0.68], hazeAmount: 0.22 },
	mountainPath: { file: 'photo-mountain-path', shape: 1.5, focus: 0.46, towards: [0.515, 0.55], haze: [1, 0.86, 0.6], hazeAmount: 0.3 },
	forest: { file: 'photo-forest', shape: 1.5, focus: 0.34, towards: [0.56, 0.5], haze: [0.86, 0.91, 0.95], hazeAmount: 0.24 },
} satisfies Record<string, PhotoScene>;

export type PhotoName = keyof typeof photoScenes;
