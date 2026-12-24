import gsap from 'gsap';
import { photoScenes, type PhotoName } from '../world/photos';
import { input } from '../world/state';

interface Photo {
	name: PhotoName;
	title: string;
	text: string;
}

const dialog = document.querySelector<HTMLDialogElement>('[data-photo-dialog]')!;
const find = <T extends HTMLElement>(name: string) => dialog.querySelector<T>(`[data-photo-${name}]`)!;
const stage = find('stage');
const plain = find<HTMLImageElement>('plain');
const photos: Photo[] = JSON.parse(find('list').textContent!);
const openers = [...document.querySelectorAll<HTMLButtonElement>('[data-open-photo]')];

let current = 0;
let closer = 0;
let unmount = () => {};
let onToggle = (_open: boolean) => {};

const moving = () => document.documentElement.dataset.motion === 'on';

function pause(on: boolean) {
	input.paused = on;
	dispatchEvent(new Event('natours:pause'));
	onToggle(on);
}

async function show(index: number) {
	current = (index + photos.length) % photos.length;
	const photo = photos[current];
	closer = 0;
	unmount();
	unmount = () => {};
	stage.replaceChildren();
	find('title').textContent = photo.title;
	find('text').textContent = photo.text;
	// The small picture is already loaded and covers the wait for the world. Alone it must be sharp.
	plain.src = moving() ? openers[current].querySelector('img')!.currentSrc : `/worlds/${photoScenes[photo.name].file}.webp`;
	find('hint').hidden = !moving();
	if (!moving()) return;
	const { mountPhoto } = await import('../world/mountPhoto');
	if (!dialog.open || photos[current] !== photo) return;
	const place = document.createElement('div');
	place.style.height = '100%';
	stage.replaceChildren(place);
	unmount = mountPhoto(place, photo.name, () => closer);
}

/** The photo grows from its place on the page until it fills the screen. */
function grow(from: HTMLElement, reverse = false): Promise<void> {
	const box = from.getBoundingClientRect();
	const frame = `inset(${box.top}px ${innerWidth - box.right}px ${innerHeight - box.bottom}px ${box.left}px round 3rem)`;
	const full = 'inset(0px 0px 0px 0px round 0rem)';
	return new Promise((done) => {
		gsap.fromTo(dialog, { clipPath: reverse ? full : frame }, {
			clipPath: reverse ? frame : full,
			duration: moving() ? 0.8 : 0,
			ease: 'power3.inOut',
			clearProps: 'clipPath',
			onComplete: done,
		});
	});
}

async function open(index: number) {
	pause(true);
	dialog.showModal();
	show(index);
	await grow(openers[index]);
}

async function close() {
	const opener = openers[current];
	await grow(opener, true);
	dialog.close();
}

export function setUpPhotos(toggled: (open: boolean) => void): void {
	onToggle = toggled;
	openers.forEach((button, index) => button.addEventListener('click', () => open(index)));
	find('close').addEventListener('click', close);
	dialog.querySelectorAll<HTMLElement>('[data-photo-step]').forEach((button) =>
		button.addEventListener('click', () => show(current + Number(button.dataset.photoStep))),
	);
	dialog.addEventListener('cancel', (event) => {
		event.preventDefault();
		close();
	});
	dialog.addEventListener('keydown', (event) => {
		if (event.key === 'ArrowRight') show(current + 1);
		if (event.key === 'ArrowLeft') show(current - 1);
	});
	dialog.addEventListener('close', () => {
		unmount();
		unmount = () => {};
		stage.replaceChildren();
		pause(false);
		openers[current].focus({ preventScroll: true });
	});

	const step = (amount: number) => (closer = Math.min(1, Math.max(0, closer + amount)));
	dialog.addEventListener('wheel', (event) => {
		event.preventDefault();
		step(-event.deltaY * 0.0009);
	}, { passive: false });

	// One finger looks around, two fingers step closer.
	const fingers = new Map<number, PointerEvent>();
	let spread = 0;
	const lift = (event: PointerEvent) => {
		fingers.delete(event.pointerId);
		spread = 0;
	};
	dialog.addEventListener('pointerdown', (event) => fingers.set(event.pointerId, event));
	dialog.addEventListener('pointerup', lift);
	dialog.addEventListener('pointercancel', lift);
	dialog.addEventListener('pointermove', (event) => {
		if (event.pointerType === 'mouse' || !fingers.has(event.pointerId)) return;
		fingers.set(event.pointerId, event);
		const [a, b] = fingers.values();
		if (b) {
			const now = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
			if (spread) step((now - spread) * 0.004);
			spread = now;
		} else {
			input.pointerX = (event.clientX / innerWidth) * 2 - 1;
			input.pointerY = (event.clientY / innerHeight) * 2 - 1;
		}
	});
}
