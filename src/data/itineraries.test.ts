import { expect, test } from 'vitest';
import { dated, itineraries, tourLink, type Day, type ItinerarySlug } from './itineraries';
import { getTour } from './tours';

test('describes every day of a tour', () => {
	for (const [slug, itinerary] of Object.entries(itineraries)) {
		const days: Day[] = itinerary.days;
		expect(days.reduce((sum, day) => sum + (day.length ?? 1), 0)).toBe(getTour(slug as ItinerarySlug).days);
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

test('links to a page only when there is one', () => {
	expect(tourLink('sea-explorer')).toBe('/tours/sea-explorer');
	expect(tourLink('snow-adventurer')).toBe('/#snow-adventurer');
});
