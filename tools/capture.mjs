// Takes pictures of every section for review.
// Usage: node tools/capture.mjs <site address> <output folder> [width] [height]
// With STILLS=1 it saves only the 3D world, for src/assets/stills.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const [address, folder, width = '1440', height = '810'] = process.argv.slice(2);
if (!address || !folder) throw new Error('Usage: node tools/capture.mjs <address> <folder> [width] [height]');

const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist'] });
const phone = Number(width) < 700;
const page = await browser.newPage({
	viewport: { width: Number(width), height: Number(height) },
	hasTouch: phone,
	isMobile: phone,
	reducedMotion: 'no-preference',
});
page.on('console', (message) => ['error', 'warning'].includes(message.type()) && console.log(message.type(), message.text()));
page.on('pageerror', (error) => console.log('page error', error.message));
await mkdir(folder, { recursive: true });
await page.goto(address);
await page.waitForSelector('[data-world-state=on]', { timeout: 30000 });
await page.waitForTimeout(4000);

const stills = Boolean(process.env.STILLS);
if (stills) {
	await page.evaluate(() => (document.documentElement.dataset.stills = ''));
	await page.addStyleTag({ content: 'body > :not([data-world]) { visibility: hidden !important }' });
}

const count = await page.locator('[data-scene]').count();
for (let i = 0; i < count; i++) {
	await page.evaluate((index) => {
		const box = document.querySelectorAll('[data-scene]')[index].getBoundingClientRect();
		window.scrollTo({ top: box.top + scrollY + box.height / 2 - innerHeight / 2, behavior: 'instant' });
	}, i);
	await page.waitForTimeout(2500);
	await page.screenshot(stills ? { path: `${folder}/${i}.jpg`, type: 'jpeg', quality: 86 } : { path: `${folder}/${i}.png` });
}
const rate = await page.evaluate(() => new Promise((done) => {
	let frames = 0;
	const start = performance.now();
	const count = () => (++frames, performance.now() - start < 2000 ? requestAnimationFrame(count) : done(Math.round(frames / 2)));
	requestAnimationFrame(count);
}));
console.log('frames per second:', rate, '| sideways overflow:', await page.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await browser.close();
