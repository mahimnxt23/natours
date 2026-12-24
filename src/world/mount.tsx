import { createRoot } from 'react-dom/client';
import { pickQuality, readDevice } from '../lib/quality';
import { World } from './World';

/** Starts the 3D world. Returns a function that removes it again. */
export function mountWorld(container: HTMLElement, veil: HTMLElement, onReady: () => void): () => void {
	const root = createRoot(container);
	root.render(<World quality={pickQuality(readDevice())} veil={veil} onReady={onReady} />);
	return () => root.unmount();
}
