import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

export type StageName = 'valley' | 'sea' | 'forest' | 'ridge';
type Point = [number, number, number];

interface Shot {
	stage: StageName;
	at: Point;
	look: Point;
	/** Where to look instead on a tall phone screen. */
	lookTall?: Point;
}

/** One camera position per page section, in page order. */
export const shots: Shot[] = [
	{ stage: 'valley', at: [118, 9, -262], look: [40, 58, -620], lookTall: [40, 34, -620] },
	{ stage: 'valley', at: [72, 7, -430], look: [10, 34, -760] },
	{ stage: 'valley', at: [14, 14, -640], look: [-150, 36, -1200] },
	{ stage: 'sea', at: [0, 5, 62], look: [-16, 11, -60], lookTall: [14, 3, -60] },
	{ stage: 'forest', at: [0, 0, 0], look: [0, 0, -1] },
	{ stage: 'ridge', at: [92, 96, 128], look: [-70, 118, -60], lookTall: [-60, 80, -60] },
];

/** Camera positions within one stage. */
export const placesIn = (stage: StageName): Point[] => shots.filter((shot) => shot.stage === stage).map((shot) => shot.at);

/** How far the camera travels into a stage while the page scrolls towards it. */
const approach: Record<StageName, number> = { valley: 60, sea: 34, forest: 0.6, ridge: 46 };

const valley = shots.filter((shot) => shot.stage === 'valley');
const curve = (points: Point[]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal');
const valleyPath = curve(valley.map((shot) => shot.at));
const valleyLook = curve(valley.map((shot) => shot.look));
const valleyLookTall = curve(valley.map((shot) => shot.lookTall ?? shot.look));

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

export function viewAt(journey: number, view: View, tall = false): View {
	const last = shots.length - 1;
	const j = MathUtils.clamp(journey, 0, last);
	const from = Math.min(Math.floor(j), last - 1);
	const t = j - from;
	const crossing = shots[from].stage !== shots[from + 1].stage;

	if (!crossing) {
		valleyPath.getPoint(j / (valley.length - 1), view.position);
		(tall ? valleyLookTall : valleyLook).getPoint(j / (valley.length - 1), view.target);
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
export function lookUp(view: View, ending: number): void {
	if (view.stage !== 'ridge') return;
	const amount = MathUtils.smoothstep(ending, 0, 1);
	view.position.y += amount * 10;
	view.target.y += amount * 40;
}
