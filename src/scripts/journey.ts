import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { journeyPosition } from '../lib/journey';
import { motionWanted, saveMotion } from '../lib/motion';
import type { RouteName } from '../world/shots';
import { input } from '../world/state';
import { measureShades, moveShades } from './shades';
import { cancelLoading, finishLoading, showProgress, startLoading } from './preloader';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const veil = document.querySelector<HTMLElement>('[data-veil]')!;
const container = document.querySelector<HTMLElement>('[data-world]')!;
const scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
const stops = [...document.querySelectorAll<HTMLAnchorElement>('[data-stop]')];
const stills = [...document.querySelectorAll<HTMLElement>('[data-still]')];
const trails = [...document.querySelectorAll<HTMLElement>('[data-trail]')];
const motionSwitch = document.querySelector<HTMLButtonElement>('[data-motion-switch]')!;

const footer = document.querySelector<HTMLElement>('footer')!;

let centres: number[] = [];
let footerTop = 0;

function measure() {
	centres = scenes.map((scene) => {
		const box = scene.getBoundingClientRect();
		return box.top + scrollY + box.height / 2;
	});
	footerTop = footer.getBoundingClientRect().top + scrollY;
	measureShades();
	follow();
}

function follow() {
	input.ending = Math.min(1, Math.max(0, (scrollY + innerHeight - footerTop) / innerHeight));
	input.journey = journeyPosition(scrollY + innerHeight / 2, centres);
	for (const trail of trails) {
		trail.style.setProperty('--journey', input.journey.toFixed(3));
		trail.style.setProperty('--walked', (input.journey / (scenes.length - 1)).toFixed(3));
	}
	moveShades();
	const current = Math.round(input.journey);
	stills.forEach((still, i) => still.classList.toggle('current', i === current));
	stops.forEach((stop) => (stop.dataset.stop === scenes[current].id ? stop.setAttribute('aria-current', 'true') : stop.removeAttribute('aria-current')));
}

function hasWebGL(): boolean {
	// Without a graphics card the browser would draw every pixel on the processor, a few frames per second.
	const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
	if (!gl) return false;
	const info = gl.getExtension('WEBGL_debug_renderer_info');
	const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
	gl.getExtension('WEBGL_lose_context')?.loseContext();
	return !/swiftshader|llvmpipe|softpipe|basic render/i.test(name);
}

/**
 * Draws one text section and its photos once, almost invisibly, while the preloader covers the page.
 * Otherwise the browser prepares those effects during the first scroll, which shows as a jerk.
 */
function rehearse(): () => void {
	const copy = document.querySelector<HTMLElement>('[data-rehearse]')!.cloneNode(true) as HTMLElement;
	for (const part of [copy, ...copy.querySelectorAll('*')]) {
		for (const name of ['id', 'data-scene', 'data-rehearse', 'data-stop', 'data-photos', 'data-depth']) part.removeAttribute(name);
	}
	copy.inert = true;
	copy.setAttribute('aria-hidden', 'true');
	copy.style.cssText = 'position: fixed; inset: 0; z-index: 21; margin: 0; opacity: 0.005; pointer-events: none';
	document.body.append(copy);
	return () => copy.remove();
}

/** Everything that moves. Returns a function that stops it all. */
function startMotion(): () => void {
	let stopped = false;
	let unmount = () => {};
	let endRehearsal = () => {};

	const giveUp = () => {
		// Pictures for this visit only. The saved choice stays as it is.
		setMotion(false);
	};
	startLoading(() => {
		giveUp();
		motionSwitch.focus({ preventScroll: true });
	});

	const lenis = new Lenis({ autoRaf: false, anchors: true });
	lenis.stop();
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
		try {
			await start();
		} catch {
			giveUp();
		}
	};
	const start = async () => {
		if (stopped) return;
		if (!hasWebGL()) {
			delete root.dataset.motion;
			cancelLoading();
			motionSwitch.hidden = true;
			return;
		}
		endRehearsal = rehearse();
		const { mountWorld } = await import('../world/mount');
		if (stopped) return;
		unmount = mountWorld(container, container.dataset.world as RouteName, veil, {
			onProgress: showProgress,
			onReady: () => {
				root.dataset.worldState = 'on';
				endRehearsal();
				finishLoading().then(() => stopped || lenis.start());
			},
			onFail: giveUp,
		});
	};
	if (document.readyState === 'complete') load();
	else addEventListener('load', () => setTimeout(load, 50), { once: true });

	return () => {
		stopped = true;
		cancelLoading();
		endRehearsal();
		unmount();
		animations.revert();
		gsap.ticker.remove(tick);
		lenis.destroy();
		removeEventListener('pointermove', point);
		veil.removeAttribute('style');
		delete root.dataset.worldState;
	};
}

clearTimeout((window as Window & { uncover?: number }).uncover);

let stop: (() => void) | undefined;

function setMotion(on: boolean) {
	stop?.();
	stop = undefined;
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
