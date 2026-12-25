import { use, useMemo } from 'react';
import { Mesh, type MeshStandardMaterial } from 'three';
import { loadModel } from '../assets';
import { addAir, type Air } from '../atmosphere';

type Props = React.ComponentProps<'group'> & { file: string; air: Air; shine?: number };

/** A scanned or modelled object, standing in the same air as its surroundings. */
export function Model({ file, air, shine = 1, ...rest }: Props) {
	const { scene } = use(loadModel(file));
	const copy = useMemo(() => {
		const clone = scene.clone(true);
		clone.traverse((part) => {
			if (!(part instanceof Mesh)) return;
			const material = (part.material as MeshStandardMaterial).clone();
			material.envMapIntensity = shine;
			addAir(material, air);
			part.material = material;
		});
		return clone;
	}, [scene, air, shine]);
	return (
		<group {...rest}>
			<primitive object={copy} />
		</group>
	);
}
