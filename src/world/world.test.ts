import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { landHeight, riverX } from './landscape';
import { shots } from './mood';
import { cameraAt } from './path';

test('the river runs below the water line all the way to the sea', () => {
	for (let z = 95; z >= -190; z -= 5) expect(landHeight(riverX(z), z)).toBeLessThan(0);
});

test('the camera stays above land and water for the whole journey', () => {
	const position = new Vector3();
	const target = new Vector3();
	for (let j = 0; j <= shots.length - 1; j += 0.02) {
		cameraAt(j, position, target);
		expect(position.y).toBeGreaterThan(Math.max(0, landHeight(position.x, position.z)) + 2);
	}
});

test('the camera reaches the exact shot planned for each section', () => {
	const position = new Vector3();
	shots.forEach((shot, index) => {
		cameraAt(index, position, new Vector3());
		expect(position.distanceTo(new Vector3(...shot.at))).toBeLessThan(0.01);
	});
});
