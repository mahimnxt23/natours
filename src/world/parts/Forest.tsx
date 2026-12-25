import { use, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, Object3D, OneFactor, Vector3, ZeroFactor } from 'three';
import { loadPicture, loadTrees, sampleHeight, type Heights } from '../assets';
import { addAir } from '../atmosphere';
import { placeInValley, valleyAir } from '../stages/Valley';

/** Two crossed pictures of a real fir. `tree` picks which of the two scanned trees. */
function buildCross(tree: number): BufferGeometry {
	const positions: number[] = [];
	const uvs: number[] = [];
	const normals: number[] = [];
	const indices: number[] = [];
	for (let view = 0; view < 2; view++) {
		const start = positions.length / 3;
		const left = (tree * 2 + view) / 4;
		for (const [x, y] of [[-0.25, 0], [0.25, 0], [0.25, 1], [-0.25, 1]]) {
			positions.push(view ? 0 : x, y, view ? -x : 0);
			uvs.push(left + (x + 0.25) / 2, y);
			normals.push(view ? 0 : x * 2, 1, view ? -x * 2 : 0);
		}
		indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
	geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
	geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
	geometry.setIndex(indices);
	return geometry;
}

/** The forest is cut into bands along the valley, so trees behind the camera cost nothing. */
const BANDS = 10;

interface Props {
	heights: Heights;
	count: number;
	copies: number;
	sharp: boolean;
}

export function Forest({ heights, count, copies, sharp }: Props) {
	const places = use(loadTrees());
	const picture = use(loadPicture(sharp ? 'firs.webp' : 'firs-small.webp'));
	const shapes = useMemo(() => [buildCross(0), buildCross(1)], []);
	const material = useMemo(() => {
		const m = new MeshLambertMaterial({ map: picture, alphaTest: 0.3, alphaToCoverage: true, side: DoubleSide });
		// Soft edges need alpha, but the canvas itself must stay opaque.
		m.blending = CustomBlending;
		m.blendSrc = OneFactor;
		m.blendDst = ZeroFactor;
		m.blendSrcAlpha = ZeroFactor;
		m.blendDstAlpha = OneFactor;
		addAir(m, valleyAir, (shader) => {
			// Inside and near the ground a fir is darker than at its lit tips.
			shader.fragmentShader = shader.fragmentShader
				.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(0.1, 1.25, smoothstep(0.2, 1.0, vMapUv.y));')
				// Both sides of the flat picture get the light of a round tree.
				.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
		});
		return m;
	}, [picture]);

	const groups = useMemo(() => {
		const tree = new Object3D();
		const at = new Vector3();
		const tint = new Color();
		const lists = Array.from({ length: BANDS * 2 * 2 }, () => ({ matrices: [] as number[], tints: [] as number[] }));
		// Near trees first: the graphics card then skips most of what stands behind them.
		const order = Array.from({ length: count }, (_, n) => n).sort((a, b) => places[a * 3] - places[b * 3]);
		for (let n = 0; n < count * copies; n++) {
			const copy = n % copies;
			const i = order[Math.floor(n / copies)] + copy * count;
			const k = (i % count) * 3;
			const spread = copy ? 0.0035 : 0;
			const u = places[k] / 32768 + Math.sin(i * 12.99) * spread * 1.8;
			const v = places[k + 1] / 32768 + Math.cos(i * 78.23) * spread;
			placeInValley(u, v, sampleHeight(heights, u, v), at);
			// Copies can land in the water.
			if (at.y < 0.35) continue;
			tree.rotation.y = i * 2.39;
			tree.scale.setScalar((places[k + 2] / 32768) * (4.3 - copy * 0.6 + (i % 5) * 0.16));
			// The bare lower trunk goes into the undergrowth.
			tree.position.copy(at).setY(at.y - tree.scale.y * 0.22);
			tree.updateMatrix();
			const band = Math.min(BANDS - 1, Math.max(0, Math.floor(u * BANDS)));
			const list = lists[(band * 2 + (copy ? 1 : 0)) * 2 + (i % 2)];
			list.matrices.push(...tree.matrix.elements);
			tint.setHSL(0.27 + (i % 7) * 0.012, 0.16, 0.38 + (i % 5) * 0.055).toArray(list.tints, list.tints.length);
		}
		return lists.flatMap(({ matrices, tints }, n) => {
			if (!matrices.length) return [];
			const mesh = new InstancedMesh(shapes[n % 2], material, matrices.length / 16);
			mesh.instanceMatrix.array.set(matrices);
			mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(tints), 3);
			// Before the land, so no light is computed for ground that trees hide.
			mesh.renderOrder = -1;
			// Layer 1 is not mirrored in the lake. One tree of each group is enough there.
			if (Math.floor(n / 2) % 2) mesh.layers.set(1);
			return [mesh];
		});
	}, [places, heights, count, copies, shapes, material]);

	return groups.map((mesh, i) => <primitive key={i} object={mesh} />);
}
