import { Color, Vector3, type Material, type WebGLProgramParametersWithUniforms } from 'three';

/** Air between the camera and far things: bluish in general, glowing towards the sun. */
export interface Air {
	colour: Color;
	glow: Color;
	sun: Vector3;
	density: number;
}

type Change = (shader: WebGLProgramParametersWithUniforms) => void;

export function addAir(material: Material, air: Air, change?: Change): void {
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, {
			airColour: { value: air.colour },
			airGlow: { value: air.glow },
			airSun: { value: air.sun },
			airDensity: { value: air.density },
		});
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				vec4 placed = vec4(transformed, 1.0);
				#ifdef USE_INSTANCING
					placed = instanceMatrix * placed;
				#endif
				vPlace = (modelMatrix * placed).xyz;`,
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				'#include <common>\nvarying vec3 vPlace;\nuniform vec3 airColour, airGlow, airSun;\nuniform float airDensity;',
			)
			.replace(
				'#include <opaque_fragment>',
				`#include <opaque_fragment>
				vec3 ray = vPlace - cameraPosition;
				float distanceAway = length(ray);
				float towardsSun = pow(max(dot(ray / distanceAway, airSun), 0.0), 5.0);
				float thick = 1.0 - exp(-distanceAway * airDensity * mix(1.0, 0.55, smoothstep(0.0, 130.0, vPlace.y)));
				gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(airColour, airGlow, towardsSun), thick);`,
			);
		change?.(shader);
	};
}
