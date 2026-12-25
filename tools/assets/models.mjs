// Turns the raw Poly Haven models into the small files in public/worlds.
// Setup, in any folder outside the site:
//   npm install @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
// Usage, from that folder: node <this file copied there> <folder with raw models> <output folder>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureTransform } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { writeFile } from 'node:fs/promises';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const [raw, out] = process.argv.slice(2);
if (!raw || !out) throw new Error('Usage: node models.mjs <raw folder> <output folder>');

// None of these is ever closer than about 25 metres, so roughness is one number and the relief can be coarse.
const models = {
	ship: { source: 'ship_pinnace', ratio: 0.28, error: 0.002, colour: 512, large: /hull|sails|aft/, relief: 512, flat: /interior|details|deck/ },
	cliff: { source: 'coastal_cliff_02', ratio: 0.03, error: 0.004, colour: 1024, relief: 1024 },
	rocks: { source: 'coast_rocks_05', ratio: 0.022, error: 0.004, colour: 1024, relief: 1024 },
};

/** Texture coordinates between 0 and 1 can be stored in two bytes. The material gets the scale to undo it. */
function fitCoordinates(document) {
	const extension = document.createExtension(KHRTextureTransform);
	for (const material of document.getRoot().listMaterials()) {
		const lists = document.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives())
			.filter((part) => part.getMaterial() === material)
			.map((part) => part.getAttribute('TEXCOORD_0'));
		const low = [0, 1].map((axis) => Math.min(...lists.map((list) => list.getMin([])[axis])));
		const span = [0, 1].map((axis) => Math.max(...lists.map((list) => list.getMax([])[axis])) - low[axis]);
		for (const list of new Set(lists)) {
			for (let i = 0; i < list.getCount(); i++) {
				list.setElement(i, list.getElement(i, []).map((value, axis) => (value - low[axis]) / span[axis]));
			}
		}
		for (const info of [material.getBaseColorTextureInfo(), material.getNormalTextureInfo()]) {
			info?.setExtension('KHR_texture_transform', extension.createTransform().setOffset(low).setScale(span));
		}
	}
}

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

for (const [name, { source, ratio, error, colour, large, relief, flat }] of Object.entries(models)) {
	const document = await io.read(`${raw}/${source}/${source}.gltf`);
	for (const material of document.getRoot().listMaterials()) {
		material.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setMetallicFactor(0).setRoughnessFactor(0.85);
		if (flat?.test(material.getName())) material.setNormalTexture(null);
	}
	const webp = (slots, size, quality, pattern) =>
		textureCompress({ encoder: sharp, targetFormat: 'webp', slots, pattern, resize: [size, size], quality, effort: 100 });
	await document.transform(
		prune(),
		dedup(),
		weld(),
		simplify({ simplifier: MeshoptSimplifier, ratio, error }),
		...(large ? [webp(/baseColor/, 1024, 74, large)] : []),
		webp(/baseColor/, colour, 76, large && new RegExp(`^(?!.*(${large.source}))`)),
		webp(/normal/, relief, 58),
		fitCoordinates,
		meshopt({ encoder: MeshoptEncoder, level: 'high', quantizeTexcoord: 14 }),
	);
	const file = await io.writeBinary(document);
	await writeFile(`${out}/${name}.glb`, file);
	console.log(name, Math.round(file.length / 1024), 'KB');
}
