import type { ImageMetadata } from 'astro';

/** The pictures of an eager import.meta.glob, in order of file name. */
export function inOrder(files: Record<string, { default: ImageMetadata }>): ImageMetadata[] {
	return Object.keys(files).sort().map((path) => files[path].default);
}
