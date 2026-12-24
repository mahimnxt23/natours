import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { journeyPosition } from '../lib/journey';
import { motionWanted, saveMotion } from '../lib/motion';
import { input } from '../world/state';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const sky = document.querySelector<HTMLElement>('[data-sky]')!;
const container = document.querySelector<HTMLElement>('[data-world]')!;
const scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
const stops = [...document.querySelectorAll<HTMLAnchorElement>('[data-stop]')];
const stills = [...document.querySelectorAll<HTMLElement>('[data-still]')];
const trail = stops[0].closest('ol')!;
const motionSwitch = document.querySelector<HTMLButtonElement>('[data-motion-switch]')!;

let centres: number[] = [];

function measure() {
	centres = scenes.map((scene) => {
		const box = scene.getBoundingClientRect();
		return box.top + scrollY + box.height / 2;
	});
	follow();
}

function follow() {
	input.journey = journeyPosition(scrollY + innerHeight / 2, centres);
	trail.style.setProperty('--walked', (input.journey / (scenes.length - 1)).toFixed(3));
	const current = Math.round(input.journey);
	stills.forEach((still, i) => still.classList.toggle('current', i === current));
	stops.forEach((stop, i) => (i === current ? stop.setAttribute('aria-current', 'true') : stop.removeAttribute('aria-current')));
}

function hasWebGL(): boolean {
	return Boolean(document.createElement('canvas').getContext('webgl2'));
}

/** Everything that moves. Returns a function that stops it all. */
function startMotion(): () => void {
	let stopped = false;
	let unmount = () => {};

	const lenis = new Lenis({ autoRaf: false, anchors: true });
	const tick = (time: number) => lenis.raf(time * 1000);
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add(tick);
	gsap.ticker.lagSmoothing(0);

	const point = (event: PointerEvent) => {
		if (event.pointerType !== 'mouse') return;
		input.pointerX = (event.clientX / innerWidth) * 2 - 1;
		input.pointerY = (event.clientY / innerHeight) * 2 - 1;
	};
	addEventListener('pointermove', point, { passive: true });

	const animations = gsap.context(() => {
		// The word sinks behind the mountains instead of scrolling away with the page.
		gsap.to('[data-word]', {
			y: () => innerHeight * 0.62,
			ease: 'none',
			scrollTrigger: { trigger: '#start', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
		});
		document.querySelectorAll<HTMLElement>('[data-depth]').forEach((photo) => {
			const travel = Number(photo.dataset.depth) * 22;
			gsap.fromTo(photo, { yPercent: travel }, {
				yPercent: -travel,
				ease: 'none',
				scrollTrigger: { trigger: '[data-photos]', start: 'top bottom', end: 'bottom top', scrub: true },
			});
		});
	});

	const load = async () => {
		if (stopped) return;
		if (!hasWebGL()) {
			delete root.dataset.motion;
			motionSwitch.hidden = true;
			return;
		}
		const { mountWorld } = await import('../world/mount');
		if (stopped) return;
		unmount = mountWorld(container, sky, () => (root.dataset.worldState = 'on'));
	};
	if (document.readyState === 'complete') load();
	else addEventListener('load', () => setTimeout(load, 50), { once: true });

	return () => {
		stopped = true;
		unmount();
		animations.revert();
		gsap.ticker.remove(tick);
		lenis.destroy();
		removeEventListener('pointermove', point);
		sky.removeAttribute('style');
		delete root.dataset.worldState;
	};
}

let stop: (() => void) | undefined;

function setMotion(on: boolean) {
	stop?.();
	if (on) root.dataset.motion = 'on';
	else delete root.dataset.motion;
	stop = on ? startMotion() : undefined;
	motionSwitch.setAttribute('aria-checked', String(on));
}

motionSwitch.hidden = false;
motionSwitch.addEventListener('click', () => {
	const on = motionSwitch.getAttribute('aria-checked') !== 'true';
	saveMotion(on);
	setMotion(on);
});

addEventListener('scroll', follow, { passive: true });
new ResizeObserver(measure).observe(document.body);
addEventListener('resize', measure);
measure();
setMotion(motionWanted());
