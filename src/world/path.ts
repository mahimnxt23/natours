import { CatmullRomCurve3, Vector3 } from 'three';
import { landHeight } from './landscape';
import { shots } from './mood';

const curve = (points: [number, number, number][]) =>
	new CatmullRomCurve3(points.map((point) => new Vector3(...point)), false, 'centripetal');
const positions = curve(shots.map((shot) => shot.at));
const targets = curve(shots.map((shot) => shot.look));
const tallTargets = curve(shots.map((shot) => shot.lookTall ?? shot.look));

const CLEARANCE = 3;

/** Camera position and target for a journey position. Never below the ground. */
export function cameraAt(journey: number, position: Vector3, target: Vector3, tall = false): void {
	const t = Math.min(1, Math.max(0, journey / (shots.length - 1)));
	positions.getPoint(t, position);
	(tall ? tallTargets : targets).getPoint(t, target);
	position.y = Math.max(position.y, landHeight(position.x, position.z) + CLEARANCE);
}
