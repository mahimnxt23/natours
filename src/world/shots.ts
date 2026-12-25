import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

export type StageName = 'valley' | 'sea' | 'forest' | 'ridge';
export type RouteName = 'home' | 'sea-explorer' | 'forest-hiker' | 'snow-adventurer';
export type Point = [number, number, number];

interface Shot {
	stage: StageName;
	at: Point;
	look: Point;
	/** Where to look instead on a tall phone screen. */
	lookTall?: Point;
}

interface Route {
	/** One camera position per page section, in page order. */
	shots: Shot[];
	/** How far the camera rises, and how far it looks up, while the footer comes in. */
	ending: { rise: number; look: number };
}

const routes: Record<RouteName, Route> = {
	home: {
		shots: [
			{ stage: 'valley', at: [118, 9, -262], look: [40, 58, -620], lookTall: [40, 34, -620] },
			{ stage: 'valley', at: [72, 7, -430], look: [10, 34, -760] },
			{ stage: 'valley', at: [14, 14, -640], look: [-150, 36, -1200] },
			{ stage: 'sea', at: [0, 5, 62], look: [-16, 11, -60], lookTall: [14, 3, -60] },
			{ stage: 'forest', at: [0, 0, 0], look: [0, 0, -1] },
			{ stage: 'ridge', at: [92, 96, 128], look: [-70, 118, -60], lookTall: [-60, 80, -60] },
		],
		ending: { rise: 10, look: 40 },
	},
	'sea-explorer': {
		shots: [
			{ stage: 'sea', at: [-6, 4, 70], look: [-4, 22, -46], lookTall: [10, 16, -46] },
			{ stage: 'sea', at: [-26, 7, 16], look: [-15, 1, -50], lookTall: [8, 4, -50] },
			{ stage: 'sea', at: [12, 4.5, 54], look: [13, -1.5, 20], lookTall: [22, -2, 20] },
			{ stage: 'sea', at: [-52, 10, -82], look: [30, 1, -66], lookTall: [30, 4, -56] },
			{ stage: 'sea', at: [-40, 9, -40], look: [-30, 16, -160] },
		],
		ending: { rise: 14, look: 24 },
	},
	// It opens on the lookout, then walks the lake in the valley from its near end to its far one.
	'forest-hiker': {
		shots: [
			{ stage: 'forest', at: [0, 0, 0], look: [0, 0, -1] },
			{ stage: 'valley', at: [112, 5, -170], look: [140, 14, -330] },
			{ stage: 'valley', at: [78, 4, -375], look: [-40, 30, -560] },
			{ stage: 'valley', at: [40, 1.8, -600], look: [70, 14, -780] },
			{ stage: 'valley', at: [-70, 5, -770], look: [-50, 24, -920] },
			{ stage: 'valley', at: [-120, 72, -850], look: [-200, 34, -1100] },
			{ stage: 'valley', at: [-160, 44, -940], look: [-250, 50, -1250] },
		],
		ending: { rise: 10, look: 40 },
	},
	// Up the east side of the mountain, over the summit on day four and down the south side.
	'snow-adventurer': {
		shots: [
			{ stage: 'ridge', at: [170, 72, 150], look: [-60, 125, 0] },
			{ stage: 'ridge', at: [250, 8, 70], look: [0, 70, 50] },
			{ stage: 'ridge', at: [112, 80, -10], look: [-60, 105, 20] },
			{ stage: 'ridge', at: [62, 58, 72], look: [-90, 115, 30] },
			{ stage: 'ridge', at: [-28, 148, 34], look: [-112, 150, 16] },
			{ stage: 'ridge', at: [90, 44, 200], look: [-40, 70, 60] },
			{ stage: 'ridge', at: [180, 34, 230], look: [-60, 70, 20] },
		],
		ending: { rise: 10, look: 50 },
	},
};

/** How far the camera travels into a stage while the page scrolls towards it. */
const approach: Record<StageName, number> = { valley: 60, sea: 34, forest: 0.6, ridge: 46 };

/** Neighbouring shots in the same stage, joined into one smooth path. */
interface Path {
	first: number;
	last: number;
	at: CatmullRomCurve3;
	look: CatmullRomCurve3;
	lookTall: CatmullRomCurve3;
}

export interface Course extends Route {
	/** The stages this page needs. */
	stages: StageName[];
	/** The path each shot belongs to. */
	paths: Path[];
}

const curve = (points: Point[]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal');

export function createCourse(name: RouteName): Course {
	const { shots, ending } = routes[name];
	const paths: Path[] = [];
	for (let first = 0; first < shots.length; ) {
		let last = first;
		while (shots[last + 1]?.stage === shots[first].stage) last++;
		const own = shots.slice(first, last + 1);
		const path = {
			first,
			last,
			at: curve(own.map((shot) => shot.at)),
			look: curve(own.map((shot) => shot.look)),
			lookTall: curve(own.map((shot) => shot.lookTall ?? shot.look)),
		};
		own.forEach(() => paths.push(path));
		first = last + 1;
	}
	return { shots, ending, paths, stages: [...new Set(shots.map((shot) => shot.stage))] };
}

/** Camera positions of a page within one stage. */
export const placesIn = ({ shots }: Course, stage: StageName): Point[] => shots.filter((shot) => shot.stage === stage).map((shot) => shot.at);

export interface View {
	stage: StageName;
	/** 0 when the stage is clear, 1 when the mist hides the change between stages. */
	veil: number;
	/** -1 to 1: before, at, or after the shot planned for this stage. */
	along: number;
	position: Vector3;
	target: Vector3;
}

export const createView = (): View => ({ stage: 'valley', veil: 0, along: 0, position: new Vector3(), target: new Vector3() });

const forward = new Vector3();

export function viewAt({ shots, paths }: Course, journey: number, view: View, tall = false): View {
	const last = shots.length - 1;
	const j = MathUtils.clamp(journey, 0, last);
	const from = Math.min(Math.floor(j), last - 1);
	const t = j - from;
	const path = paths[from];

	if (path === paths[from + 1]) {
		const along = (j - path.first) / (path.last - path.first);
		path.at.getPoint(along, view.position);
		// A smooth curve swings a little past its points. Downwards that would take the camera under the water.
		view.position.y = Math.max(view.position.y, Math.min(shots[from].at[1], shots[from + 1].at[1]));
		(tall ? path.lookTall : path.look).getPoint(along, view.target);
		view.stage = shots[from].stage;
		view.veil = 0;
		view.along = t;
		return view;
	}

	const shot = shots[t < 0.5 ? from : from + 1];
	view.stage = shot.stage;
	view.along = t < 0.5 ? t * 2 : t * 2 - 2;
	view.veil = MathUtils.smoothstep(0.33 - Math.abs(t - 0.5), 0, 0.27);
	view.position.set(...shot.at);
	view.target.set(...((tall && shot.lookTall) || shot.look));
	forward.copy(view.target).sub(view.position).setY(0).normalize();
	view.position.addScaledVector(forward, view.along * approach[shot.stage]);
	view.target.addScaledVector(forward, Math.max(0, view.along) * approach[shot.stage]);
	return view;
}

/** At the end of the page the camera rises and looks up, which leaves open sky for the last words. */
export function lookUp({ shots, ending }: Course, view: View, amount: number): void {
	if (view.stage !== shots[shots.length - 1].stage) return;
	const eased = MathUtils.smoothstep(amount, 0, 1);
	view.position.y += eased * ending.rise;
	view.target.y += eased * ending.look;
}
