import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createCourse, createView, lookUp, viewAt } from './shots';

const home = createCourse('home');
const { shots } = home;

test.each(['home', 'sea-explorer', 'forest-hiker', 'snow-adventurer'] as const)('reaches the planned shot in the middle of every section of %s', (name) => {
	const course = createCourse(name);
	course.shots.forEach((shot, index) => {
		const view = viewAt(course, index, createView());
		expect(view.position.distanceTo(new Vector3(...shot.at))).toBeLessThan(0.01);
		expect(view.veil).toBe(0);
	});
});

test.each(['home', 'sea-explorer', 'forest-hiker', 'snow-adventurer'] as const)('never dips below the shots on either side of %s, so it stays out of the water', (name) => {
	const course = createCourse(name);
	const view = createView();
	for (let from = 0; from < course.shots.length - 1; from++) {
		if (course.paths[from] !== course.paths[from + 1]) continue;
		const lowest = Math.min(course.shots[from].at[1], course.shots[from + 1].at[1]);
		for (let t = 0; t < 1; t += 0.02) expect(viewAt(course, from + t, view).position.y).toBeGreaterThanOrEqual(lowest - 0.001);
	}
});

test('changes stage only while the mist hides it', () => {
	const view = createView();
	let before = viewAt(home, 0, view).stage;
	for (let j = 0; j <= shots.length - 1; j += 0.01) {
		viewAt(home, j, view);
		if (view.stage !== before) expect(view.veil).toBeGreaterThan(0.95);
		before = view.stage;
	}
});

test('stays on the journey when asked for a place outside it', () => {
	expect(viewAt(home, -3, createView()).stage).toBe('valley');
	expect(viewAt(home, 99, createView()).stage).toBe(shots.at(-1)!.stage);
});

test('looks up at the end of the page, only in the last stage', () => {
	const last = viewAt(home, shots.length - 1, createView());
	const before = last.target.y;
	lookUp(home, last, 0);
	expect(last.target.y).toBe(before);
	lookUp(home, last, 1);
	expect(last.target.y).toBeGreaterThan(before);

	const first = viewAt(home, 0, createView());
	const height = first.position.y;
	lookUp(home, first, 1);
	expect(first.position.y).toBe(height);
});

test('knows which stages a page needs', () => {
	expect(home.stages).toEqual(['valley', 'sea', 'forest', 'ridge']);
	expect(createCourse('sea-explorer').stages).toEqual(['sea']);
	expect(createCourse('forest-hiker').stages).toEqual(['forest', 'valley']);
	expect(createCourse('snow-adventurer').stages).toEqual(['ridge']);
});
