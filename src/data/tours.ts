export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Tour {
	slug: string;
	name: string;
	days: number;
	maxPeople: number;
	guides: number;
	lodging: string;
	difficulty: Difficulty;
	priceUsd: number;
	summary: string;
}

export const tours = [
	{
		slug: 'sea-explorer',
		name: 'The Sea Explorer',
		days: 3,
		maxPeople: 30,
		guides: 2,
		lodging: 'Cozy hotels',
		difficulty: 'Easy',
		priceUsd: 297,
		summary:
			'Three days along the coast. You sail out on a tall ship at dusk, walk the tide line at low water and sleep in a warm harbour hotel every night.',
	},
	{
		slug: 'forest-hiker',
		name: 'The Forest Hiker',
		days: 7,
		maxPeople: 40,
		guides: 6,
		lodging: 'Tents we provide',
		difficulty: 'Medium',
		priceUsd: 497,
		summary:
			'A week under the pines, following the river from camp to camp. We carry the tents, you carry your lunch.',
	},
	{
		slug: 'snow-adventurer',
		name: 'The Snow Adventurer',
		days: 5,
		maxPeople: 15,
		guides: 3,
		lodging: 'Tents we provide',
		difficulty: 'Hard',
		priceUsd: 897,
		summary:
			'Five days on the high ridge in a small group. Cold mornings, long views and a summit on day four.',
	},
] as const satisfies readonly Tour[];

export type TourSlug = (typeof tours)[number]['slug'];

export function getTour(slug: TourSlug): Tour {
	return tours.find((tour) => tour.slug === slug)!;
}
