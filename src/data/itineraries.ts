import type { TourSlug } from './tours';

export interface Day {
	title: string;
	/** Where the day starts and ends. */
	stretch: string;
	text: string;
	facts: [name: string, value: string][];
}

export interface Itinerary {
	/** One line under the name of the tour. */
	promise: string;
	/** One entry per day. */
	days: Day[];
	included: string[];
	bring: string[];
}

/** Every place on these routes is invented. */
export const itineraries = {
	'sea-explorer': {
		promise: 'Three days under sail, and one long walk on the bottom of the sea.',
		days: [
			{
				title: 'Out on the evening tide',
				stretch: 'Merrow Harbour to Lantern Bay',
				text: 'You come aboard at four. The crew will hand you a rope if you want one, or a cup of soup if you do not. We clear the harbour wall as the sun goes down and eat on deck, with the coast turning dark on one side.',
				facts: [['At sea', '4 hours'], ['On foot', '1 km'], ['You sleep in', 'The Harbour House']],
			},
			{
				title: 'The sea steps back',
				stretch: 'Lantern Bay to the Gull Stacks, on foot',
				text: 'At low water the bay empties, and for about three hours you can walk out to the rocks. There are pools, kelp and a stone arch that is under water by lunch. The guides know when to turn around. The afternoon is yours.',
				facts: [['At sea', 'Not today'], ['On foot', '7 km'], ['You sleep in', 'The Harbour House']],
			},
			{
				title: 'Round the head and home',
				stretch: 'Lantern Bay to Merrow Harbour',
				text: 'We sail close under Hollow Head, where the gulls nest and complain about visitors. Lunch is at anchor in the lee of the cliffs. By five you are back on the quay where you started, walking slightly sideways.',
				facts: [['At sea', '6 hours'], ['On foot', '1 km'], ['Home by', 'Five in the afternoon']],
			},
		],
		included: ['Two nights at The Harbour House, with breakfast', 'All meals on board', 'Both passages on the tall ship', 'Two guides, and boots for the tide walk'],
		bring: ['A warm jacket, also in July', 'Shoes that may get wet', 'Something for seasickness, just in case'],
	},
} satisfies Partial<Record<TourSlug, Itinerary>>;

export type ItinerarySlug = keyof typeof itineraries;

export const hasPage = (slug: TourSlug): slug is ItinerarySlug => slug in itineraries;

/** The page of a tour, or its section on the start page while it has none. */
export const tourLink = (slug: TourSlug): string => (hasPage(slug) ? `/tours/${slug}` : `/#${slug}`);
