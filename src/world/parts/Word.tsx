import { useFrame, useThree } from '@react-three/fiber';
import { use, useRef } from 'react';
import { CanvasTexture, MathUtils, SRGBColorSpace, type MeshBasicMaterial } from 'three';
import { input } from '../state';

/** The page's own font, painted on a canvas so mountains can stand in front of it. */
const paint = (async () => {
	const family = getComputedStyle(document.documentElement).getPropertyValue('--font-park') || 'sans-serif';
	const font = `800 420px ${family}`;
	await document.fonts.load(font, 'Outdoors').catch(() => {});
	const canvas = document.createElement('canvas');
	canvas.width = 2048;
	canvas.height = 512;
	const context = canvas.getContext('2d')!;
	context.font = font;
	context.letterSpacing = '-18px';
	context.textAlign = 'center';
	context.fillStyle = '#fff';
	context.fillText('Outdoors', 1024, 390, 2000);
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;
})();

/** Stands in the sky behind the peaks and fades once the visitor sets off. */
export function Word() {
	const texture = use(paint);
	const material = useRef<MeshBasicMaterial>(null);
	const tall = useThree((state) => state.size.width < state.size.height);
	useFrame(() => {
		// Still pictures leave the word out, because the page shows its own there.
		const still = 'stills' in document.documentElement.dataset;
		material.current!.opacity = still ? 0 : 1 - MathUtils.smoothstep(input.journey, 0.12, 0.6);
	});
	return (
		// Layer 1 is seen by the camera but not by the water, so the lake shows no mirrored letters.
		<mesh layers={1} position={tall ? [-172, 372, -1525] : [-63, 372, -1554]} rotation-y={0.215} scale={tall ? 690 : 1230}>
			<planeGeometry args={[1, 0.25]} />
			<meshBasicMaterial ref={material} map={texture} transparent depthWrite={false} color="#fffaf0" toneMapped={false} />
		</mesh>
	);
}
