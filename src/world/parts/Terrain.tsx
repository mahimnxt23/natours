import { useMemo } from 'react';
import { Box3, BufferAttribute, BufferGeometry, Sphere, type Material, type Vector3 } from 'three';
import type { Heights } from '../assets';

interface Props {
	heights: Heights;
	/** Use every nth measured point. */
	step: number;
	/** Turns map position (0 to 1) and metres into a place in the world. */
	place: (u: number, v: number, metres: number, out: Vector3) => Vector3;
	material: Material;
	scratch: Vector3;
}

const TILES = 6;

/** The land in tiles, so the graphics card can skip everything outside the view. */
export function Terrain({ heights, step, place, material, scratch }: Props) {
	const tiles = useMemo(() => {
		const columns = Math.floor((heights.columns - 1) / step) + 1;
		const rows = Math.floor((heights.rows - 1) / step) + 1;
		const positions = new Float32Array(columns * rows * 3);
		const uvs = new Float32Array(columns * rows * 2);
		for (let r = 0; r < rows; r++) {
			for (let c = 0; c < columns; c++) {
				const i = r * columns + c;
				const u = (c * step) / heights.columns;
				const v = (r * step) / heights.rows;
				place(u, v, heights.metres[r * step * heights.columns + c * step], scratch).toArray(positions, i * 3);
				uvs[i * 2] = u;
				uvs[i * 2 + 1] = 1 - v;
			}
		}
		const position = new BufferAttribute(positions, 3);
		const uv = new BufferAttribute(uvs, 2);

		const build = (c0: number, c1: number, r0: number, r1: number) => {
			const indices = new Uint32Array((c1 - c0) * (r1 - r0) * 6);
			let k = 0;
			for (let r = r0; r < r1; r++) {
				for (let c = c0; c < c1; c++) {
					const i = r * columns + c;
					indices.set([i, i + columns, i + 1, i + 1, i + columns, i + columns + 1], k);
					k += 6;
				}
			}
			const geometry = new BufferGeometry();
			geometry.setAttribute('position', position);
			geometry.setAttribute('uv', uv);
			geometry.setIndex(new BufferAttribute(indices, 1));
			return geometry;
		};

		// One pass over the whole land gives normals without seams between tiles.
		const whole = build(0, columns - 1, 0, rows - 1);
		whole.computeVertexNormals();
		const edge = (n: number, size: number) => Math.round((n / TILES) * (size - 1));
		return Array.from({ length: TILES * TILES }, (_, n) => {
			const [c, r] = [n % TILES, Math.floor(n / TILES)];
			const [c0, c1, r0, r1] = [edge(c, columns), edge(c + 1, columns), edge(r, rows), edge(r + 1, rows)];
			const tile = build(c0, c1, r0, r1);
			tile.setAttribute('normal', whole.getAttribute('normal'));
			// All tiles share one list of points, so each needs its own bounds from its own points.
			const box = new Box3();
			for (let row = r0; row <= r1; row++) {
				for (let column = c0; column <= c1; column++) box.expandByPoint(scratch.fromArray(positions, (row * columns + column) * 3));
			}
			tile.boundingSphere = box.getBoundingSphere(new Sphere());
			return tile;
		});
	}, [heights, step, place, scratch]);

	return tiles.map((geometry, i) => <mesh key={i} geometry={geometry} material={material} />);
}
