export type Quality = 'high' | 'low';

export interface Device {
	cores: number;
	/** Gigabytes. Not every browser reports it. */
	memory?: number;
	touch: boolean;
	/** The visitor saves data or has a slow connection. */
	thrifty?: boolean;
}

export function pickQuality({ cores, memory, touch, thrifty }: Device): Quality {
	return touch || thrifty || cores <= 4 || (memory !== undefined && memory <= 4) ? 'low' : 'high';
}

export function readDevice(): Device {
	const { deviceMemory, connection } = navigator as Navigator & {
		deviceMemory?: number;
		connection?: { saveData?: boolean; effectiveType?: string };
	};
	return {
		cores: navigator.hardwareConcurrency ?? 4,
		memory: deviceMemory,
		touch: matchMedia('(pointer: coarse)').matches,
		thrifty: Boolean(connection && (connection.saveData || /2g|3g/.test(connection.effectiveType ?? ''))),
	};
}
