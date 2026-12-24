import { expect, test } from 'vitest';
import { journeyPosition } from './journey';

const centres = [400, 1400, 3400];

test('clamps before the first and after the last scene', () => {
	expect(journeyPosition(-50, centres)).toBe(0);
	expect(journeyPosition(9999, centres)).toBe(2);
});

test('is a whole number at each scene centre', () => {
	expect(centres.map((c) => journeyPosition(c, centres))).toEqual([0, 1, 2]);
});

test('moves evenly between scenes of different heights', () => {
	expect(journeyPosition(900, centres)).toBe(0.5);
	expect(journeyPosition(2400, centres)).toBe(1.5);
});

test('stays at the start with no scenes or only one', () => {
	expect(journeyPosition(500, [])).toBe(0);
	expect(journeyPosition(500, [100])).toBe(0);
});
