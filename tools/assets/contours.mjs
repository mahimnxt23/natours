// Draws the height lines (and the lake) for the tour maps from the measured land.
// Usage: node tools/assets/contours.mjs   (writes src/data/valley-map.json and src/data/ridge-map.json)
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

/** The size of the drawing. */
const [WIDTH, HEIGHT] = [480, 360];
const CELL = 5;
const measured = JSON.parse(await readFile('public/worlds/terrain.json', 'utf8'));

/**
 * `area` is the part of the land on the map, 0 to 1. Lines are drawn at `levels` metres above `base`.
 * With `lake`, everything below `base` is water, as in src/world/stages/Valley.tsx.
 */
async function draw(name, { area, base, levels, lake = false }) {
	const { low, high } = measured[name];
	const { data, info } = await sharp(`public/worlds/${name}-height.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	const metres = (c, r) => {
		const i = (Math.min(info.height - 1, Math.max(0, r)) * info.width + Math.min(info.width - 1, Math.max(0, c))) * info.channels;
		return low + ((data[i] * 256 + data[i + 1]) / 16383) * (high - low);
	};

	// One frame of points outside the drawing keeps every shape closed.
	const columns = WIDTH / CELL + 5;
	const rows = HEIGHT / CELL + 5;
	const at = (n) => (n - 2) * CELL;
	const land = Array.from({ length: rows }, (_, r) =>
		Array.from({ length: columns }, (_, c) => {
			const x = Math.round((area.left + (at(c) / WIDTH) * (area.right - area.left)) * info.width);
			const y = Math.round((area.top + (at(r) / HEIGHT) * (area.bottom - area.top)) * info.height);
			let sum = 0;
			for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) sum += metres(x + dx, y + dy);
			return sum / 81 - base;
		}),
	);

	/** Closed lines around everything where `value` is above zero. */
	function outline(value) {
		const field = land.map((row, r) => row.map((m, c) => (r === 0 || c === 0 || r === rows - 1 || c === columns - 1 ? -1 : value(m))));
		const next = new Map();
		const cross = (c0, r0, c1, r1) => {
			const [a, b] = [field[r0][c0], field[r1][c1]];
			const t = a / (a - b);
			return [at(c0 + (c1 - c0) * t), at(r0 + (r1 - r0) * t)].map((n) => n.toFixed(2)).join();
		};
		for (let r = 0; r < rows - 1; r++) {
			for (let c = 0; c < columns - 1; c++) {
				// Walk around the cell; the shape lies to the right of the line that leaves it.
				const corners = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]];
				const [enter, leave] = [[], []];
				corners.forEach((corner, i) => {
					const other = corners[(i + 1) % 4];
					const [a, b] = [field[corner[1]][corner[0]] > 0, field[other[1]][other[0]] > 0];
					if (a === b) return;
					const [p, q] = corner[0] + corner[1] * columns < other[0] + other[1] * columns ? [corner, other] : [other, corner];
					(a ? leave : enter).push(cross(...p, ...q));
				});
				leave.forEach((point, i) => next.set(point, enter[i]));
			}
		}
		const lines = [];
		while (next.size) {
			const start = next.keys().next().value;
			const line = [];
			for (let point = start; next.has(point); ) {
				line.push(point.split(',').map(Number));
				const following = next.get(point);
				next.delete(point);
				point = following;
			}
			if (line.length > 9) lines.push(line);
		}
		return lines;
	}

	/** A soft path through every third point. */
	const path = (lines) =>
		lines
			.map((line) => {
				const points = line.filter((_, i) => i % 3 === 0);
				const middle = (i) => points[i % points.length].map((n, k) => Math.round((n + points[(i + 1) % points.length][k]) / 2)).join(' ');
				return `M${middle(0)}${points.map((_, i) => `Q${points[(i + 1) % points.length].map(Math.round).join(' ')} ${middle(i + 1)}`).join('')}Z`;
			})
			.join('');

	const map = { ...(lake && { lake: path(outline((m) => -m)) }), heights: levels.map((level) => path(outline((m) => m - level))) };
	await writeFile(`src/data/${name}-map.json`, `${JSON.stringify(map, null, '\t')}\n`);
	console.log(name, 'characters:', JSON.stringify(map).length);
}

await draw('valley', { area: { left: 100 / 1541, right: 1100 / 1541, top: 42.5 / 835, bottom: 792.5 / 835 }, base: 1235, levels: [90, 260, 470, 700, 980], lake: true });
await draw('ridge', { area: { left: 0.28, right: 0.93, top: 0.36, bottom: 0.8 }, base: 0, levels: [2250, 2450, 2700, 2950, 3200, 3500, 3800] });
