import type { TourSlug } from './tours';

export interface Day {
	title: string;
	/** How many days this part takes. One when left out. */
	length?: number;
	/** Where the day starts and ends. */
	stretch: string;
	text: string;
	facts: [name: string, value: string][];
}

export interface Itinerary {
	/** One line under the name of the tour. */
	promise: string;
	/** One entry per day, or per few days that belong together. */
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
	'forest-hiker': {
		promise: 'Seven days along one long lake. We carry the tents.',
		days: [
			{
				title: 'Down through the pines',
				stretch: 'Cold Gate to Heron Camp',
				text: 'We meet at the lookout, look at the whole week from above, and then walk down into it. The path is soft and mostly downhill. The tents are up when you arrive, because two of the guides left before breakfast.',
				facts: [['On foot', '9 km'], ['Uphill', '120 m'], ['Camp', 'Among the firs, by the water']],
			},
			{
				title: 'Along the Long Water',
				length: 2,
				stretch: 'Heron Camp to Granite Landing',
				text: 'Two days with the lake on one side and rock walls on the other. We swim at lunch if anyone is brave enough. On the second evening the guides teach you to read the map, and from then on somebody from the group walks in front.',
				facts: [['On foot', '14 and 12 km'], ['Uphill', '310 m a day'], ['Camp', 'On a flat shelf under the cliff']],
			},
			{
				title: 'A day without boots',
				stretch: 'Out from Granite Landing and back',
				text: 'Your feet get the day off. Take a canoe out to the middle, where it is so quiet that you can hear the paddles drip. Or stay in camp, read, and be asked to stir the soup.',
				facts: [['On foot', 'To the canoes'], ['Paddling', 'As far as you like'], ['Camp', 'Same place, same tent']],
			},
			{
				title: 'The far shore',
				length: 2,
				stretch: 'Granite Landing to Cedar Bend',
				text: 'The forest is older here and the path gets narrower. There are roots, a rope bridge and a stream you cross with your boots around your neck. These are the longest days, and the ones people talk about at home.',
				facts: [['On foot', '16 and 13 km'], ['Uphill', '450 m a day'], ['Camp', 'Under the oldest trees']],
			},
			{
				title: 'Up and out',
				stretch: 'Cedar Bend to the High Saddle',
				text: 'One last climb, taken slowly. From the top you can see the lake from end to end and point at every place you slept. A bus is waiting on the other side, with sandwiches.',
				facts: [['On foot', '8 km'], ['Uphill', '620 m'], ['Home by', 'Four in the afternoon']],
			},
		],
		included: ['Six nights in a tent, with a proper mattress', 'Breakfast and dinner in camp', 'Six guides, who also carry the tents', 'Canoes and life jackets on day four'],
		bring: ['Boots you have already walked in', 'A sleeping bag and a rain jacket', 'Your own lunch on the first day'],
	},
} satisfies Partial<Record<TourSlug, Itinerary>>;

export interface DatedDay extends Day {
	id: string;
	/** Such as "Day 1" or "Days 2 and 3". */
	when: string;
}

/** Counts through the days, so every part knows its own number. */
export function dated(days: readonly Day[]): DatedDay[] {
	let next = 1;
	return days.map((day) => {
		const first = next;
		next += day.length ?? 1;
		return { ...day, id: `day-${first}`, when: next - first > 1 ? `Days ${first} and ${next - 1}` : `Day ${first}` };
	});
}

export type ItinerarySlug = keyof typeof itineraries;

export const hasPage = (slug: TourSlug): slug is ItinerarySlug => slug in itineraries;

/** The page of a tour, or its section on the start page while it has none. */
export const tourLink = (slug: TourSlug): string => (hasPage(slug) ? `/tours/${slug}` : `/#${slug}`);
