import { useFrame, useThree } from '@react-three/fiber';
import { use, useMemo, useRef } from 'react';
import { MathUtils, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { loadData, loadPicture } from './assets';
import { photoScenes, type PhotoName, type PhotoScene } from './photos';
import { input } from './state';

const fragment = /* glsl */ `
	uniform sampler2D photo, depth;
	uniform vec2 cover, shift, towards;
	uniform float zoom, focus, time, hazeAmount;
	uniform vec4 water;
	uniform vec3 haze;
	varying vec2 place;

	float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
	float noise(vec2 p) {
		vec2 i = floor(p), f = fract(p);
		f = f * f * (3.0 - 2.0 * f);
		return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
	}
	float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }

	// Where a point of this depth is found in the photo when the camera has moved.
	vec2 seen(vec2 p, float d) {
		return towards + (p - towards) / (1.0 + zoom * (0.12 + d)) - shift * (d - focus);
	}
	float depthAt(vec2 p) { return texture2D(depth, clamp(p, 0.002, 0.998)).r; }

	void main() {
		vec2 p = (place - 0.5) * cover + 0.5;

		// Walk from near to far until the ray meets the surface.
		const float STEPS = 44.0;
		float layer = 1.0, last = 1.0;
		vec2 at = seen(p, layer);
		for (float i = 0.0; i < STEPS; i++) {
			if (depthAt(at) >= layer) break;
			last = layer;
			layer -= 1.0 / STEPS;
			at = seen(p, layer);
		}
		for (int i = 0; i < 5; i++) {
			float middle = (layer + last) * 0.5;
			if (depthAt(seen(p, middle)) >= middle) layer = middle; else last = middle;
		}
		layer = max(layer, 0.0);
		at = seen(p, layer);
		float d = depthAt(at);

		// Ripples on water.
		float fromTop = 1.0 - at.y;
		float wet = step(0.001, water.y) * smoothstep(water.x, water.x + 0.03, fromTop) * step(fromTop, water.y)
			* smoothstep(water.z, water.z + 0.04, d) * smoothstep(water.w, water.w - 0.1, d);
		vec3 still = texture2D(photo, clamp(at, 0.002, 0.998)).rgb;
		// Only dark or reflecting areas move, so the banks stay solid.
		wet *= smoothstep(0.32, 0.12, abs(still.r - still.b) + still.r * 0.35);
		float scale = mix(90.0, 26.0, clamp(d * 1.6, 0.0, 1.0));
		at.x += wet * (noise(vec2(at.x * scale * 0.6, at.y * scale * 3.0 - time * 1.1)) - 0.5) * 0.012;
		at.y += wet * (noise(vec2(at.x * scale * 0.5 + 9.0, at.y * scale * 3.4 - time * 1.4)) - 0.5) * 0.009;

		// Clouds drift: two copies slide and take turns, so there is no jump.
		float sky = smoothstep(0.02, 0.0, d) * smoothstep(0.0, 0.03, 0.03 - depthAt(at - vec2(0.0, 0.03)));
		float a = fract(time * 0.018), b = fract(a + 0.5);
		vec3 drift = mix(
			texture2D(photo, clamp(at + vec2(0.035 * (a - 0.5), 0.0), 0.002, 0.998)).rgb,
			texture2D(photo, clamp(at + vec2(0.035 * (b - 0.5), 0.0), 0.002, 0.998)).rgb,
			abs(a * 2.0 - 1.0));
		vec3 colour = mix(texture2D(photo, clamp(at, 0.002, 0.998)).rgb, drift, sky);

		// Mist between the layers of the land.
		float far = smoothstep(0.42, 0.05, d) * smoothstep(0.0, 0.03, d);
		float bank = cloud(vec2(at.x * 3.2 - time * 0.03, at.y * 7.0 + time * 0.006));
		colour = mix(colour, haze * haze, far * smoothstep(0.42, 0.85, bank) * hazeAmount * 2.0);

		// Fine grain hides the limited sharpness of a photo filling the screen.
		colour *= 1.0 + (hash(gl_FragCoord.xy + fract(time) * 91.0) - 0.5) * 0.06;
		gl_FragColor = vec4(colour, 1.0);
		#include <colorspace_fragment>
	}`;

interface Props {
	name: PhotoName;
	/** Reads how far the camera has moved in, about -1 to 1. */
	progress: () => number;
	strength?: number;
}

export function PhotoWorld({ name, progress, strength = 1 }: Props) {
	const scene: PhotoScene = photoScenes[name];
	const photo = use(loadPicture(`${scene.file}.webp`));
	const depth = use(loadData(`${scene.file}-depth.webp`));
	const mesh = useRef<Mesh>(null);
	const size = useThree((state) => state.size);
	const material = useMemo(() => {
		const w = scene.water;
		return new ShaderMaterial({
			depthTest: false,
			depthWrite: false,
			toneMapped: false,
			uniforms: {
				photo: { value: photo },
				depth: { value: depth },
				cover: { value: new Vector2(1, 1) },
				shift: { value: new Vector2() },
				towards: { value: new Vector2(scene.towards[0], 1 - scene.towards[1]) },
				zoom: { value: 0 },
				focus: { value: scene.focus },
				time: { value: 0 },
				hazeAmount: { value: scene.hazeAmount },
				haze: { value: new Vector3(...scene.haze) },
				water: { value: w ? new Vector4(w.top, w.bottom, w.far, w.near) : new Vector4() },
			},
			vertexShader: 'varying vec2 place;\nvoid main() { place = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
			fragmentShader: fragment,
		});
	}, [photo, depth, scene]);

	useFrame((_, delta) => {
		const u = material.uniforms;
		const step = Math.min(delta, 0.1);
		const time = (u.time.value += step);
		const screen = size.width / size.height;
		const margin = 0.93;
		u.cover.value.set(Math.min(1, screen / scene.shape) * margin, Math.min(1, scene.shape / screen) * margin);
		// A slow breath keeps the view alive even when nobody moves the pointer.
		const x = input.pointerX * 0.042 + Math.sin(time * 0.23) * 0.016;
		const y = input.pointerY * -0.024 + Math.sin(time * 0.17 + 1) * 0.008;
		u.shift.value.x = MathUtils.damp(u.shift.value.x, x * strength, 2.5, step);
		u.shift.value.y = MathUtils.damp(u.shift.value.y, y * strength, 2.5, step);
		u.zoom.value = 0.12 + progress() * 0.22 + Math.sin(time * 0.11) * 0.02;
	});

	return (
		<mesh ref={mesh} material={material} frustumCulled={false} renderOrder={-10}>
			<planeGeometry args={[1, 1]} />
		</mesh>
	);
}
