import { expect, test } from 'vitest';
import { Pace } from './pace';

/** Feeds frames from a pretend graphics card until nothing has changed for a while. */
function watch(pace: Pace, stage: string, cost: (pixels: number) => number, frames = 1200) {
	for (let i = 0; i < frames; i++) pace.feed(stage, cost(pace.pixels(stage)));
}

test('keeps full sharpness on a fast device', () => {
	const pace = new Pace(2_000_000, 400_000);
	watch(pace, 'valley', () => 1 / 60);
	expect(pace.pixels('valley')).toBe(2_000_000);
});

test('finds a number of pixels that runs smoothly', () => {
	const pace = new Pace(2_000_000, 400_000);
	const cost = (pixels: number) => 0.004 + pixels / 50_000_000;
	watch(pace, 'valley', cost);
	expect(cost(pace.pixels('valley'))).toBeLessThan(1 / 48);
	expect(pace.pixels('valley')).toBeGreaterThan(400_000);
	expect(pace.pixels('sea')).toBe(2_000_000);
});

test('does not blur the picture when fewer pixels do not help', () => {
	const pace = new Pace(2_000_000, 400_000);
	watch(pace, 'valley', () => 1 / 30);
	expect(pace.pixels('valley')).toBe(2_000_000);
});

test('gives sharpness back after a busy moment', () => {
	const pace = new Pace(2_000_000, 400_000);
	watch(pace, 'valley', (pixels) => 0.004 + pixels / 50_000_000, 120);
	expect(pace.pixels('valley')).toBeLessThan(2_000_000);
	watch(pace, 'valley', () => 1 / 60);
	expect(pace.pixels('valley')).toBe(2_000_000);
});

test('does not swing between sharp and slow', () => {
	const pace = new Pace(2_000_000, 400_000);
	const cost = (pixels: number) => Math.max(1 / 60, pixels / 50_000_000);
	watch(pace, 'valley', cost, 6000);
	let changes = 0;
	for (let i = 0; i < 6000; i++) if (pace.feed('valley', cost(pace.pixels('valley')))) changes++;
	expect(changes).toBe(0);
});

test('asks for a simpler scene when the fewest pixels are still slow', () => {
	const pace = new Pace(2_000_000, 400_000);
	watch(pace, 'valley', (pixels) => 0.02 + pixels / 30_000_000);
	expect(pace.pixels('valley')).toBe(400_000);
	expect(pace.lean).toBe(true);
	watch(pace, 'valley', () => 1 / 60);
	expect(pace.lean).toBe(false);
});

test('ignores the pause of a hidden tab', () => {
	const pace = new Pace(2_000_000, 400_000);
	watch(pace, 'valley', () => 5);
	expect(pace.pixels('valley')).toBe(2_000_000);
});
