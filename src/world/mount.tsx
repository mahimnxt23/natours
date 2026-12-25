import { createRoot } from 'react-dom/client';
import { pickQuality, readDevice } from '../lib/quality';
import { World } from './World';

export interface WorldEvents {
	/** From 0 to 1 while files load and scenes warm up. */
	onProgress: (value: number) => void;
	onReady: () => void;
	onFail: () => void;
}

/** Starts the 3D world. Returns a function that removes it again. */
export function mountWorld(container: HTMLElement, veil: HTMLElement, events: WorldEvents): () => void {
	const root = createRoot(container, {
		onUncaughtError: (error) => {
			console.error(error);
			// React is still busy with the error at this point.
			setTimeout(events.onFail);
		},
	});
	root.render(<World quality={pickQuality(readDevice())} veil={veil} events={events} />);
	return () => root.unmount();
}
