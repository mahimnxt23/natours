import { expect, test } from 'vitest';
import { itineraries, tourLink, type ItinerarySlug } from './itineraries';
import { getTour } from './tours';

test('describes every day of a tour', () => {
	for (const [slug, itinerary] of Object.entries(itineraries)) {
		expect(itinerary.days).toHaveLength(getTour(slug as ItinerarySlug).days);
	}
});

test('links to a page only when there is one', () => {
	expect(tourLink('sea-explorer')).toBe('/tours/sea-explorer');
});
