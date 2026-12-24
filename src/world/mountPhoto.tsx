import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { PhotoWorld } from './PhotoWorld';
import type { PhotoName } from './photos';

/** Opens one photo as a world. `progress` is how far the visitor has moved in, 0 to 1. */
export function mountPhoto(container: HTMLElement, name: PhotoName, progress: () => number): () => void {
	const root = createRoot(container);
	root.render(
		<Canvas flat dpr={[1, 1.5]} resize={{ scroll: false }}>
			<Suspense fallback={null}>
				<PhotoWorld name={name} progress={progress} strength={1.2} />
			</Suspense>
		</Canvas>,
	);
	return () => root.unmount();
}
