import { expect, test } from 'vitest';
import { getTour, tours } from './tours';

test('keeps the original tour facts', () => {
	const facts = tours.map((t) => [t.name, t.days, t.maxPeople, t.guides, t.difficulty, t.priceUsd]);
	expect(facts).toEqual([
		['The Sea Explorer', 3, 30, 2, 'Easy', 297],
		['The Forest Hiker', 7, 40, 6, 'Medium', 497],
		['The Snow Adventurer', 5, 15, 3, 'Hard', 897],
	]);
});

test('finds a tour by its slug', () => {
	expect(getTour('forest-hiker').name).toBe('The Forest Hiker');
});
