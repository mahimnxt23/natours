import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createView, shots, viewAt } from './shots';

test('reaches the planned shot in the middle of every section', () => {
	shots.forEach((shot, index) => {
		const view = viewAt(index, createView());
		expect(view.position.distanceTo(new Vector3(...shot.at))).toBeLessThan(0.01);
		expect(view.veil).toBe(0);
	});
});

test('changes stage only while the mist hides it', () => {
	const view = createView();
	let before = viewAt(0, view).stage;
	for (let j = 0; j <= shots.length - 1; j += 0.01) {
		viewAt(j, view);
		if (view.stage !== before) expect(view.veil).toBeGreaterThan(0.95);
		before = view.stage;
	}
});

test('stays on the journey when asked for a place outside it', () => {
	expect(viewAt(-3, createView()).stage).toBe('valley');
	expect(viewAt(99, createView()).stage).toBe(shots.at(-1)!.stage);
});
