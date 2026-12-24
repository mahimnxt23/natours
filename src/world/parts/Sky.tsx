import { use, useMemo } from 'react';
import { BackSide, ShaderMaterial, type Color, type Texture } from 'three';
import { loadPicture } from '../assets';

interface Props {
	file: string;
	/** Where the sun sits in the picture, 0 to 1 from left to right. */
	sunAt: number;
	/** Direction of the sun in the world, in radians from straight ahead, right is positive. */
	azimuth: number;
	horizon: Color;
	brightness?: number;
}

export function Sky({ file, sunAt, azimuth, horizon, brightness = 1 }: Props) {
	const picture = use(loadPicture(file)) as Texture;
	const material = useMemo(
		() =>
			new ShaderMaterial({
				side: BackSide,
				depthWrite: false,
				uniforms: {
					picture: { value: picture },
					turn: { value: sunAt - azimuth / (Math.PI * 2) },
					horizon: { value: horizon },
					brightness: { value: brightness },
				},
				vertexShader: /* glsl */ `
					varying vec3 direction;
					void main() {
						direction = position;
						vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
						gl_Position = p.xyww;
					}`,
				fragmentShader: /* glsl */ `
					uniform sampler2D picture;
					uniform float turn, brightness;
					uniform vec3 horizon;
					varying vec3 direction;
					void main() {
						vec3 d = normalize(direction);
						float u = fract(atan(d.x, -d.z) / 6.2831853 + turn);
						// The picture holds the sky from straight up to just under the horizon.
						float v = 1.0 - clamp(acos(clamp(d.y, -1.0, 1.0)) / 3.14159265 / 0.5195, 0.0, 0.995);
						vec3 colour = textureLod(picture, vec2(u, v), 0.0).rgb * brightness;
						colour = mix(horizon, colour, smoothstep(-0.015, 0.05, d.y));
						gl_FragColor = vec4(colour, 1.0);
						#include <tonemapping_fragment>
						#include <colorspace_fragment>
					}`,
			}),
		[picture, sunAt, azimuth, horizon, brightness],
	);
	return (
		<mesh material={material} frustumCulled={false} renderOrder={-10}>
			<sphereGeometry args={[10, 48, 24]} />
		</mesh>
	);
}
