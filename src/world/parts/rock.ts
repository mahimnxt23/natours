import type { Texture, WebGLProgramParametersWithUniforms } from 'three';

/**
 * Shared shader code for landscapes: baked light, and rock relief finer than the height map.
 * `colour` is shader code that sets diffuseColor. It can read broad, middle, fine (rock at three
 * sizes, 0 to 1), steep (1 on cliffs), facing (the slope) and may lower relief to smooth the ground.
 */
export function addRelief(shader: WebGLProgramParametersWithUniforms, rock: Texture, light: Texture, colour: string): void {
	shader.uniforms.rock = { value: rock };
	shader.uniforms.baked = { value: light };
	shader.vertexShader = shader.vertexShader
		.replace('#include <common>', '#include <common>\nvarying vec3 vFacing;\nvarying vec2 vMap;')
		.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacing = normal;\nvMap = uv;');
	shader.fragmentShader = shader.fragmentShader
		.replace(
			'uniform float airDensity;',
			`uniform float airDensity;
			varying vec3 vFacing;
			varying vec2 vMap;
			uniform sampler2D rock, baked;

			// Rock projected from three sides. Returns its height, and adds its slope to the total.
			float stone(vec2 scale, vec3 side, float depth, inout vec3 slope) {
				vec3 x = texture2D(rock, vPlace.zy * scale).rgb;
				vec3 y = texture2D(rock, vPlace.xz * scale.xx).rgb;
				vec3 z = texture2D(rock, vPlace.xy * scale).rgb;
				vec2 gx = x.gb - 0.502, gy = y.gb - 0.502, gz = z.gb - 0.502;
				slope += depth * (side.x * vec3(0.0, gx.y * scale.y, gx.x * scale.x)
					+ side.y * vec3(gy.x, 0.0, gy.y) * scale.x
					+ side.z * vec3(gz.x * scale.x, gz.y * scale.y, 0.0));
				return dot(vec3(x.r, y.r, z.r), side);
			}
			float sharpen(float v) { return clamp((v - 0.5) * 1.8 + 0.5, 0.0, 1.0); }`,
		)
		.replace(
			'#include <map_fragment>',
			`#include <map_fragment>
			vec3 facing = normalize(vFacing);
			vec3 side = pow(abs(facing), vec3(4.0));
			side /= side.x + side.y + side.z;
			vec3 slope = vec3(0.0);
			float broad = sharpen(stone(vec2(0.017, 0.007), side, 1900.0, slope));
			float middle = sharpen(stone(vec2(0.071, 0.034), side, 330.0, slope));
			// The finest grain fades out before it gets smaller than a pixel. Far land then costs a third less.
			float grain = smoothstep(260.0, 120.0, distance(vPlace, cameraPosition));
			float fine = 0.5;
			if (grain > 0.0) {
				vec3 small = vec3(0.0);
				fine = mix(0.5, sharpen(stone(vec2(0.31, 0.23), side, 45.0, small)), grain);
				slope += small * grain;
			}
			float steep = smoothstep(0.88, 0.55, facing.y);
			float relief = 1.0;
			vec2 lit = texture2D(baked, vMap).rg;
			${colour}`,
		)
		.replace(
			'#include <normal_fragment_maps>',
			`#include <normal_fragment_maps>
			slope *= relief * mix(0.25, 1.0, steep);
			normal = normalize(normal - (viewMatrix * vec4(slope - facing * dot(slope, facing), 0.0)).xyz);`,
		)
		.replace(
			'#include <lights_fragment_end>',
			`#include <lights_fragment_end>
			reflectedLight.directDiffuse *= lit.r;
			reflectedLight.directSpecular *= lit.r;
			reflectedLight.indirectDiffuse *= mix(0.25, 1.1, lit.g);`,
		);
}
