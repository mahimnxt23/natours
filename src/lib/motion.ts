/** The first value is set by a small script in the page head, before first paint. */
export function motionWanted(): boolean {
	return document.documentElement.dataset.motion === 'on';
}

export function saveMotion(on: boolean): void {
	try {
		localStorage.setItem('natours-motion', on ? 'on' : 'off');
	} catch {
		// Storage can be blocked. The choice then lasts until the page is closed.
	}
}
