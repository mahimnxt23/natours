export type Quality = 'high' | 'low';

export interface Device {
	cores: number;
	/** Gigabytes. Not every browser reports it. */
	memory?: number;
	touch: boolean;
}

export function pickQuality({ cores, memory, touch }: Device): Quality {
	return touch || cores <= 4 || (memory !== undefined && memory <= 4) ? 'low' : 'high';
}

export function readDevice(): Device {
	return {
		cores: navigator.hardwareConcurrency ?? 4,
		memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
		touch: matchMedia('(pointer: coarse)').matches,
	};
}
