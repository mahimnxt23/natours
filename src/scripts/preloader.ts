const root = document.documentElement;
const preloader = document.querySelector<HTMLElement>('[data-preloader]')!;
const skip = preloader.querySelector<HTMLButtonElement>('[data-preloader-skip]')!;

let offer = 0;
let since = 0;
let focused: Element | null = null;

/** Nobody should reach links and buttons they cannot see. */
function lock(on: boolean): void {
	if (on) focused = document.activeElement;
	for (const part of document.body.children) {
		if (part !== preloader && part instanceof HTMLElement) part.inert = on;
	}
	if (!on && focused instanceof HTMLElement && focused !== document.body) focused.focus({ preventScroll: true });
}

/** Covers the page. `onSkip` runs when the visitor would rather not wait. */
export function startLoading(onSkip: () => void): void {
	clearTimeout(offer);
	since = performance.now();
	preloader.style.setProperty('--progress', '0');
	root.dataset.loading = 'on';
	lock(true);
	skip.hidden = true;
	skip.onclick = onSkip;
	offer = window.setTimeout(() => (skip.hidden = false), 7000);
}

/** From 0 to 1. */
export function showProgress(value: number): void {
	preloader.style.setProperty('--progress', value.toFixed(3));
}

/** Uncovers the page. It stays for a moment at least, so a fast load does not flicker. */
export async function finishLoading(shortest = 1200): Promise<void> {
	clearTimeout(offer);
	const started = since;
	await new Promise((done) => setTimeout(done, Math.max(0, shortest - (performance.now() - started))));
	if (started !== since || root.dataset.loading !== 'on') return;
	root.dataset.loading = 'done';
	lock(false);
	setTimeout(() => root.dataset.loading === 'done' && delete root.dataset.loading, 1800);
}

export function cancelLoading(): void {
	clearTimeout(offer);
	if (root.dataset.loading === 'on') lock(false);
	delete root.dataset.loading;
}
