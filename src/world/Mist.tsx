import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CanvasTexture, Group, SpriteMaterial } from 'three';
import { random, riverX } from './landscape';
import type { Mood } from './mood';

function softCircle(): CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 128;
	const context = canvas.getContext('2d')!;
	const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
	gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
	gradient.addColorStop(0.45, 'rgba(255,255,255,0.35)');
	gradient.addColorStop(1, 'rgba(255,255,255,0)');
	context.fillStyle = gradient;
	context.fillRect(0, 0, 128, 128);
	return new CanvasTexture(canvas);
}

export function Mist({ mood, count }: { mood: Mood; count: number }) {
	const group = useRef<Group>(null);
	const material = useMemo(
		() => new SpriteMaterial({ map: softCircle(), transparent: true, opacity: 0.42, depthWrite: false, fog: false }),
		[],
	);
	const banks = useMemo(() => {
		const rand = random(5);
		return Array.from({ length: count }, (_, i) => {
			const z = 25 - (i / count) * 165;
			return { x: riverX(z) + (rand() - 0.5) * 60, y: 4 + rand() * 7, z, size: 26 + rand() * 30, drift: 0.2 + rand() * 0.4 };
		});
	}, [count]);

	useFrame(({ clock }) => {
		material.color.copy(mood.horizon);
		group.current!.children.forEach((bank, i) => {
			bank.position.x = banks[i].x + Math.sin(clock.elapsedTime * 0.12 * banks[i].drift + i) * 9;
		});
	});

	return (
		<group ref={group}>
			{banks.map((bank, i) => (
				<sprite key={i} material={material} position={[bank.x, bank.y, bank.z]} scale={[bank.size, bank.size * 0.32, 1]} />
			))}
		</group>
	);
}
