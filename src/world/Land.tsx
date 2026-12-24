import { useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { bounds, landHeight, lerp, random, smoothstep } from './landscape';
import { landSunDirection } from './mood';

const grass = new Color('#5cb56b');
const deepGrass = new Color('#2f8063');
const rock = new Color('#47747a');
const paleRock = new Color('#6f9793');
const snow = new Color('#f6f4e6');
const sand = new Color('#d9c48d');

/** 1 in full sun, 0 when a mountain stands between this point and the sun. */
function sunlight(point: Vector3): number {
	let light = 1;
	for (let step = 3; step < 90; step *= 1.28) {
		const clearance =
			point.y + 0.6 + landSunDirection.y * step -
			landHeight(point.x + landSunDirection.x * step, point.z + landSunDirection.z * step);
		light = Math.min(light, smoothstep(-3, 2, clearance));
		if (light === 0) break;
	}
	return light;
}

function buildLand(cell: number): BufferGeometry {
	const rand = random(7);
	const columns = Math.round((bounds.x * 2) / cell);
	const rows = Math.round((bounds.near - bounds.far) / cell);
	const grid: Vector3[] = [];
	for (let r = 0; r <= rows; r++) {
		for (let c = 0; c <= columns; c++) {
			const x = -bounds.x + (c + (rand() - 0.5) * 0.7) * cell;
			const z = bounds.near - (r + (rand() - 0.5) * 0.7) * cell;
			grid.push(new Vector3(x, landHeight(x, z), z));
		}
	}

	const triangles = columns * rows * 2;
	const positions = new Float32Array(triangles * 9);
	const colours = new Float32Array(triangles * 9);
	const centre = new Vector3();
	const edge = new Vector3();
	const normal = new Vector3();
	const colour = new Color();
	let offset = 0;

	const face = (a: Vector3, b: Vector3, c: Vector3) => {
		centre.copy(a).add(b).add(c).divideScalar(3);
		normal.copy(b).sub(a).cross(edge.copy(c).sub(a)).normalize();
		const flat = normal.y;
		const height = centre.y + (rand() - 0.5) * 5;

		colour.copy(grass).lerp(deepGrass, smoothstep(4, 22, height));
		colour.lerp(rock, smoothstep(0.86, 0.66, flat) * smoothstep(2, 8, height));
		colour.lerp(paleRock, smoothstep(22, 38, height) * 0.8);
		colour.lerp(snow, smoothstep(34, 42, height) * smoothstep(0.45, 0.7, flat));
		colour.lerp(sand, smoothstep(1.4, 0.3, centre.y));
		colour.multiplyScalar(lerp(0.5, 1.08, sunlight(centre)) * lerp(0.94, 1.06, rand()));

		for (const point of [a, b, c]) {
			point.toArray(positions, offset);
			colour.toArray(colours, offset);
			offset += 3;
		}
	};

	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < columns; c++) {
			const i = r * (columns + 1) + c;
			const [a, b, d, e] = [grid[i], grid[i + 1], grid[i + columns + 1], grid[i + columns + 2]];
			if ((r + c) % 2) {
				face(a, b, d);
				face(b, e, d);
			} else {
				face(a, e, d);
				face(a, b, e);
			}
		}
	}

	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(positions, 3));
	geometry.setAttribute('color', new BufferAttribute(colours, 3));
	geometry.computeVertexNormals();
	return geometry;
}

export function Land({ cell }: { cell: number }) {
	const geometry = useMemo(() => buildLand(cell), [cell]);
	return (
		<mesh geometry={geometry}>
			<meshLambertMaterial vertexColors />
		</mesh>
	);
}
