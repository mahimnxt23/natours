/**
 * The dark shade behind the text, on layers that stay on the screen.
 *
 * As part of the page it was painted in strips, and a fast scroll showed the edges of strips that were not ready.
 * Here every shade is painted once, waits just outside the view and is only moved.
 */
interface Shade {
	layer: HTMLElement;
	top: number;
	height: number;
}

const container = document.querySelector<HTMLElement>('[data-shades]')!;
const sections = [...document.querySelectorAll<HTMLElement>('[data-scene], footer')];
let shades: Shade[] = [];
let drawn = '';

/** Reads the shades from the style sheet. Sections that look the same share two layers. */
export function measureShades(): void {
	const groups = new Map<string, { look: string; members: { top: number; height: number }[] }>();
	for (const section of sections) {
		const style = getComputedStyle(section, '::before');
		if (style.content === 'none') continue;
		// A little longer than measured, so rounding leaves no bright line at the foot of the page.
		const height = Math.ceil(parseFloat(style.height)) + 2;
		const look = `height: ${height}px; background: ${style.backgroundColor} ${style.backgroundImage}; mask-image: ${style.maskImage}`;
		const top = section.getBoundingClientRect().top + scrollY + parseFloat(style.top);
		if (!groups.has(look)) groups.set(look, { look, members: [] });
		groups.get(look)!.members.push({ top, height });
	}
	const wanted = [...groups.values()].flatMap(({ look, members }) => members.slice(0, 2).map(() => look));
	if (drawn !== wanted.join('|')) {
		drawn = wanted.join('|');
		container.replaceChildren(...wanted.map((look) => {
			const layer = document.createElement('div');
			layer.style.cssText = look;
			return layer;
		}));
	}
	const layers = [...container.children] as HTMLElement[];
	let first = 0;
	shades = [...groups.values()].flatMap(({ members }) => {
		const own = layers.slice(first, (first += Math.min(2, members.length)));
		return members.map((member, i) => ({ ...member, layer: own[i % own.length] }));
	});
	document.documentElement.dataset.shades = 'on';
}

export function moveShades(): void {
	const middle = scrollY + innerHeight / 2;
	const nearest = new Map<HTMLElement, Shade>();
	const distance = (shade: Shade) => Math.abs(shade.top + shade.height / 2 - middle);
	for (const shade of shades) {
		const other = nearest.get(shade.layer);
		if (!other || distance(shade) < distance(other)) nearest.set(shade.layer, shade);
	}
	nearest.forEach(({ top, height }, layer) => {
		const y = Math.min(innerHeight, Math.max(-height, top - scrollY));
		layer.style.transform = `translateY(${Math.round(y)}px)`;
	});
}
