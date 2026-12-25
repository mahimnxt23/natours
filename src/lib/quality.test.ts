import { expect, test } from 'vitest';
import { pickQuality } from './quality';

test('gives a capable computer the full scene', () => {
	expect(pickQuality({ cores: 8, memory: 8, touch: false })).toBe('high');
	expect(pickQuality({ cores: 8, touch: false })).toBe('high');
});

test('gives slow connections the light scene', () => {
	expect(pickQuality({ cores: 8, memory: 8, touch: false, thrifty: true })).toBe('low');
});

test('gives phones and weak computers the light scene', () => {
	expect(pickQuality({ cores: 8, memory: 8, touch: true })).toBe('low');
	expect(pickQuality({ cores: 4, memory: 8, touch: false })).toBe('low');
	expect(pickQuality({ cores: 8, memory: 4, touch: false })).toBe('low');
});
