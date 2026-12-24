import { useFrame, useThree } from '@react-three/fiber';
import { use, useMemo } from 'react';
import { MathUtils, ShaderMaterial, Vector2 } from 'three';
import { loadData, loadPicture } from '../assets';
import { input } from '../state';

const fragment = /* glsl */ `
	uniform sampler2D photo, depth;
	uniform vec2 cover, shift, towards;
	uniform float zoom, focus, time;
	varying vec2 place;

	float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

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

		// Clouds drift: two copies slide and take turns, so there is no jump.
		float sky = smoothstep(0.02, 0.0, d) * smoothstep(0.0, 0.03, 0.03 - depthAt(at - vec2(0.0, 0.03)));
		float a = fract(time * 0.018), b = fract(a + 0.5);
		vec3 drift = mix(
			texture2D(photo, clamp(at + vec2(0.035 * (a - 0.5), 0.0), 0.002, 0.998)).rgb,
			texture2D(photo, clamp(at + vec2(0.035 * (b - 0.5), 0.0), 0.002, 0.998)).rgb,
			abs(a * 2.0 - 1.0));
		vec3 colour = mix(texture2D(photo, clamp(at, 0.002, 0.998)).rgb, drift, sky);

		// Fine grain hides the limited sharpness of a photo filling the screen.
		colour *= 1.0 + (hash(gl_FragCoord.xy + fract(time) * 91.0) - 0.5) * 0.06;
		gl_FragColor = vec4(colour, 1.0);
		#include <colorspace_fragment>
	}`;

/** The photo's width divided by its height. */
const SHAPE = 1.5;
/** The depth that stays still while everything else moves, 0 far to 1 near. */
const FOCUS = 0.34;

/**
 * The forest: a photo with a measured depth for every pixel, so near trees move more than far peaks.
 * `progress` reads how far the camera has moved in, about -1 to 1.
 */
export function ForestPhoto({ progress }: { progress: () => number }) {
	const photo = use(loadPicture('photo-forest.webp'));
	const depth = use(loadData('photo-forest-depth.webp'));
	const size = useThree((state) => state.size);
	const material = useMemo(() => {
		return new ShaderMaterial({
			depthTest: false,
			depthWrite: false,
			toneMapped: false,
			uniforms: {
				photo: { value: photo },
				depth: { value: depth },
				cover: { value: new Vector2(1, 1) },
				shift: { value: new Vector2() },
				towards: { value: new Vector2(0.56, 0.5) },
				zoom: { value: 0 },
				focus: { value: FOCUS },
				time: { value: 0 },
			},
			vertexShader: 'varying vec2 place;\nvoid main() { place = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
			fragmentShader: fragment,
		});
	}, [photo, depth]);

	useFrame((_, delta) => {
		const u = material.uniforms;
		const step = Math.min(delta, 0.1);
		const time = (u.time.value += step);
		const screen = size.width / size.height;
		const margin = 0.93;
		u.cover.value.set(Math.min(1, screen / SHAPE) * margin, Math.min(1, SHAPE / screen) * margin);
		// A slow breath keeps the view alive even when nobody moves the pointer.
		const x = input.pointerX * 0.026 + Math.sin(time * 0.23) * 0.01;
		const y = input.pointerY * -0.015 + Math.sin(time * 0.17 + 1) * 0.005;
		u.shift.value.x = MathUtils.damp(u.shift.value.x, x, 2.5, step);
		u.shift.value.y = MathUtils.damp(u.shift.value.y, y, 2.5, step);
		u.zoom.value = 0.05 + progress() * 0.1 + Math.sin(time * 0.11) * 0.01;
	});

	return (
		<mesh material={material} frustumCulled={false} renderOrder={-10}>
			<planeGeometry args={[1, 1]} />
		</mesh>
	);
}
