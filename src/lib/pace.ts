/** Seconds per frame. Below the first the picture counts as slow, above the second as smooth. */
const SLOW = 1 / 48;
const SMOOTH = 1 / 56;
const WINDOW = 30;
/** Smooth windows in a row before the picture gets sharper again. */
const PATIENCE = 5;
/** Frames longer than this come from a hidden tab or a single hiccup, not from drawing. */
const PAUSE = 0.25;

interface Place {
	pixels: number;
	/** Never raise above this again. */
	most: number;
	/** Average frame time before the last reduction, to see whether it helped. */
	before: number;
	from: number;
	useless: number;
	/** Fewer pixels do not help here, so something else sets the speed. */
	settled: boolean;
	/** The last change was a step up. If that turns out slow, the step before it was the limit. */
	raised: boolean;
	smooth: number;
}

/**
 * Decides how many pixels each stage may draw, from how long its frames take.
 * A computer can be busy with something else for a moment, so pixels come back in small steps
 * once the frames have been smooth for a while.
 */
export class Pace {
	/** True while a stage is slow even with the fewest pixels. */
	lean = false;
	private readonly places = new Map<string, Place>();
	private frames = 0;
	private spent = 0;

	constructor(private readonly most: number, private readonly least: number) {}

	private place(stage: string): Place {
		let place = this.places.get(stage);
		if (!place) {
			place = { pixels: this.most, most: this.most, before: 0, from: this.most, useless: 0, settled: false, raised: false, smooth: 0 };
			this.places.set(stage, place);
		}
		return place;
	}

	pixels(stage: string): number {
		return this.place(stage).pixels;
	}

	/** Uses what one stage needed as a first guess for a lighter one. */
	guess(stage: string, from: string): void {
		this.place(stage).pixels = Math.min(this.most, this.pixels(from) * 1.6);
	}

	/** Call when a stage appears. */
	enter(stage: string): void {
		const place = this.place(stage);
		place.smooth = place.before = 0;
		this.frames = this.spent = 0;
	}

	/** Call for every frame. Returns true when the number of pixels changed. */
	feed(stage: string, seconds: number): boolean {
		if (seconds > PAUSE) return false;
		this.spent += seconds;
		if (++this.frames < WINDOW) return false;
		const average = this.spent / this.frames;
		this.frames = this.spent = 0;
		return this.judge(this.place(stage), average);
	}

	/** Takes an average frame time. Returns true when the number of pixels changed. */
	judge(place: Place | string, average: number): boolean {
		if (typeof place === 'string') place = this.place(place);
		if (average <= SLOW) {
			place.before = 0;
			place.useless = 0;
			place.smooth = average <= SMOOTH ? place.smooth + 1 : 0;
			if (place.smooth < PATIENCE || place.pixels >= place.most) return false;
			place.smooth = 0;
			place.raised = true;
			this.lean = false;
			place.pixels = Math.min(place.most, place.pixels * 1.25);
			return true;
		}
		place.smooth = 0;
		if (place.settled) return false;
		if (place.before && average > place.before * 0.93) {
			// A browser that saves power draws 30 frames whatever we do. Then sharp is better than blurred.
			if (++place.useless === 2) {
				place.settled = true;
				const changed = place.pixels !== place.from;
				place.pixels = place.from;
				return changed;
			}
		} else {
			place.useless = 0;
			place.from = place.pixels;
		}
		if (place.pixels <= this.least) {
			this.lean = true;
			return false;
		}
		place.before = average;
		place.pixels = Math.max(this.least, place.pixels * Math.min(0.85, Math.max(0.5, 0.0155 / average)));
		if (place.raised) place.most = place.pixels;
		place.raised = false;
		return true;
	}
}
