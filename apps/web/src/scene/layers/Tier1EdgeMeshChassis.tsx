import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { LayerCommonProps } from '../../types/LayerCommonProps';
import { chamferBox, GeometryKit, lathe, sweep } from '../core/geometryKit';

export function Tier1EdgeMeshChassis({ materials }: LayerCommonProps) {
  const instancedContainerRef = useRef<THREE.Group | null>(null);

  const geometries = useMemo(() => {
    const hw = 0.98;
    const hd = 0.69;
    const c = 0.095;
    const framePath: Array<[number, number]> = [
      [-hw + c, -hd],
      [hw - c, -hd],
      [hw, -hd + c],
      [hw, hd - c],
      [hw - c, hd],
      [-hw + c, hd],
      [-hw, hd - c],
      [-hw, -hd + c]
    ];
    const frameProfile: Array<[number, number]> = [
      [-0.06, -0.055],
      [0.055, -0.055],
      [0.072, -0.032],
      [0.072, 0.044],
      [0.05, 0.064],
      [-0.045, 0.064],
      [-0.06, 0.044]
    ];

    const perimeterFrame = sweep(frameProfile, framePath, { closed: true, y: 0 });
    const floorPan = chamferBox(1.86, 0.038, 1.28, 0.008);
    const plinthFoot = chamferBox(0.16, 0.046, 0.16, 0.009);
    const hexBolt = lathe(
      [
        [0.016, 0],
        [0.016, 0.012],
        [0.012, 0.016],
        [0.008, 0.016],
        [0.008, 0.009],
        [0.001, 0.009]
      ],
      6
    );
    const busbar = chamferBox(1.68, 0.02, 0.024, 0.003);
    const standoff = lathe(
      [
        [0.025, 0],
        [0.025, 0.018],
        [0.019, 0.024],
        [0.019, 0.16],
        [0.023, 0.168],
        [0.013, 0.174],
        [0.013, 0.2],
        [0.004, 0.2]
      ],
      20
    );

    return {
      perimeterFrame,
      floorPan,
      plinthFoot,
      hexBolt,
      busbar,
      standoff
    };
  }, []);

  useEffect(() => {
    const container = instancedContainerRef.current;
    if (!container) {
      return;
    }

    const kit = new GeometryKit();
    const dummy = new THREE.Object3D();

    const footOffsets: Array<[number, number]> = [
      [-0.95, -0.67],
      [0.95, -0.67],
      [-0.95, 0.67],
      [0.95, 0.67]
    ];
    footOffsets.forEach(([fx, fz]) => {
      dummy.position.set(fx, -0.036, fz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kit.add('feet', geometries.plinthFoot, materials.steelBrushed, dummy.matrix, false, false);
    });

    const boltCoords: Array<[number, number]> = [];
    for (let i = 0; i < 4; i += 1) {
      const bx = -0.69 + i * 0.46;
      boltCoords.push([bx, -0.69], [bx, 0.69]);
    }
    for (let i = 0; i < 4; i += 1) {
      const bz = -0.45 + i * 0.3;
      boltCoords.push([-0.98, bz], [0.98, bz]);
    }
    boltCoords.forEach(([bx, bz]) => {
      dummy.position.set(bx, 0.062, bz);
      dummy.rotation.set(0, Math.PI / 6, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kit.add('bolts', geometries.hexBolt, materials.titaniumSatin, dummy.matrix, false, false);
    });

    for (let i = 0; i < 12; i += 1) {
      const z = -0.528 + i * 0.096;
      dummy.position.set(0, -0.008, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kit.add('busbars', geometries.busbar, materials.copperBus, dummy.matrix, false, false);
    }

    const standoffCoords: Array<[number, number]> = [
      [-0.86, -0.58],
      [0.86, -0.58],
      [-0.86, 0.58],
      [0.86, 0.58],
      [-0.86, 0],
      [0.86, 0],
      [0, -0.58],
      [0, 0.58]
    ];
    standoffCoords.forEach(([sx, sz]) => {
      dummy.position.set(sx, 0.04, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kit.add('standoffs', geometries.standoff, materials.brassStandoff, dummy.matrix, false, false);
    });

    const built = kit.buildInto(container);
    return () => {
      built.forEach((mesh) => {
        container.remove(mesh);
      });
    };
  }, [geometries, materials]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((geo) => geo.dispose());
    };
  }, [geometries]);

  return (
    <group>
      <mesh geometry={geometries.perimeterFrame} material={materials.anodizedGraphite} />
      <mesh geometry={geometries.floorPan} material={materials.anodizedDark} position={[0, -0.036, 0]} />
      <group ref={instancedContainerRef} />
    </group>
  );
}
