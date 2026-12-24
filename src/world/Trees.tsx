import { useLayoutEffect, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, InstancedMesh, Object3D } from 'three';
import { bounds, landHeight, random } from './landscape';

/** A pine made of three stacked cones, darker towards the ground. */
function buildPine(): BufferGeometry {
	const positions: number[] = [];
	const colours: number[] = [];
	const layers = [
		{ radius: 1, height: 1.7, y: 1.1, shade: 0.72 },
		{ radius: 0.78, height: 1.5, y: 1.95, shade: 0.88 },
		{ radius: 0.52, height: 1.4, y: 2.8, shade: 1.05 },
	];
	for (const { radius, height, y, shade } of layers) {
		const cone = new ConeGeometry(radius, height, 6, 1, true).translate(0, y, 0).toNonIndexed();
		positions.push(...cone.getAttribute('position').array);
		for (let i = 0; i < cone.getAttribute('position').count; i++) colours.push(shade, shade, shade);
	}
	const pine = new BufferGeometry();
	pine.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
	pine.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
	pine.computeVertexNormals();
	return pine;
}

export function Trees({ count }: { count: number }) {
	const mesh = useRef<InstancedMesh>(null);
	const pine = useMemo(buildPine, []);

	useLayoutEffect(() => {
		const rand = random(21);
		const tree = new Object3D();
		const colour = new Color();
		let placed = 0;
		for (let tries = 0; placed < count && tries < count * 40; tries++) {
			const x = (rand() - 0.5) * 190;
			const z = bounds.near - rand() * 240;
			const y = landHeight(x, z);
			const slope = Math.hypot(landHeight(x + 1, z) - y, landHeight(x, z + 1) - y);
			const grove = Math.sin(x * 0.13 + 2) + Math.sin(z * 0.11 + x * 0.04);
			if (y < 1.6 || y > 25 || slope > 1.25 || grove < rand() * 1.4 - 0.5) continue;

			const size = 0.8 + rand() * 0.95;
			tree.position.set(x, y - 0.4, z);
			tree.rotation.y = rand() * Math.PI;
			tree.scale.set(size, size * (0.95 + rand() * 0.5), size);
			tree.updateMatrix();
			mesh.current!.setMatrixAt(placed, tree.matrix);
			mesh.current!.setColorAt(placed, colour.setHSL(0.41 + rand() * 0.05, 0.42, 0.2 + rand() * 0.1));
			placed++;
		}
		mesh.current!.count = placed;
		mesh.current!.instanceMatrix.needsUpdate = true;
		mesh.current!.instanceColor!.needsUpdate = true;
	}, [count]);

	return (
		<instancedMesh ref={mesh} args={[pine, undefined, count]} frustumCulled={false}>
			<meshLambertMaterial vertexColors />
		</instancedMesh>
	);
}
