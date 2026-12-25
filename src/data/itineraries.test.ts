import { expect, test } from 'vitest';
import { dated, itineraries } from './itineraries';
import { tours } from './tours';

test('describes every day of a tour', () => {
	for (const { slug, days } of tours) {
		expect(itineraries[slug].days.reduce((sum, day) => sum + (day.length ?? 1), 0)).toBe(days);
	}
});

test('counts through days that belong together', () => {
	expect(dated(itineraries['forest-hiker'].days).map(({ id, when }) => [id, when])).toEqual([
		['day-1', 'Day 1'],
		['day-2', 'Days 2 and 3'],
		['day-4', 'Day 4'],
		['day-5', 'Days 5 and 6'],
		['day-7', 'Day 7'],
	]);
});
