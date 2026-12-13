import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { LayerCommonProps } from '../../types/LayerCommonProps';
import { chamferBox, GeometryKit, lathe } from '../core/geometryKit';

export function Tier3BrokerMessagingBus({ materials }: LayerCommonProps) {
  const instancedContainerRef = useRef<THREE.Group | null>(null);

  const geometries = useMemo(() => {
    const carrierRim = chamferBox(1.8, 0.018, 1.22, 0.005);
    const pcbBoard = chamferBox(1.74, 0.022, 1.16, 0.004);
    const outerRing = new THREE.TorusGeometry(0.46, 0.018, 14, 56);
    const innerRing = new THREE.TorusGeometry(0.28, 0.015, 14, 44);
    const shuntBar = chamferBox(0.94, 0.01, 0.022, 0.002);
    const arbiterHub = lathe(
      [
        [0.14, 0],
        [0.14, 0.024],
        [0.115, 0.036],
        [0.06, 0.036],
        [0.04, 0.048],
        [0.001, 0.048]
      ],
      28
    );
    const couplerStud = lathe(
      [
        [0.02, 0],
        [0.02, 0.014],
        [0.014, 0.018],
        [0.014, 0.048],
        [0.019, 0.054],
        [0.009, 0.058],
        [0.001, 0.058]
      ],
      16
    );
    const smdCap = chamferBox(0.032, 0.014, 0.018, 0.002);
    const outboxBlock = chamferBox(0.16, 0.022, 0.1, 0.004);

    return {
      carrierRim,
      pcbBoard,
      outerRing,
      innerRing,
      shuntBar,
      arbiterHub,
      couplerStud,
      smdCap,
      outboxBlock
    };
  }, []);

  useEffect(() => {
    const container = instancedContainerRef.current;
    if (!container) {
      return;
    }

    const kit = new GeometryKit();
    const dummy = new THREE.Object3D();

    const couplerCoords: Array<[number, number]> = [];
    for (let i = 0; i < 5; i += 1) {
      const cx = -0.72 + i * 0.36;
      couplerCoords.push([cx, -0.52], [cx, 0.52]);
    }
    for (let i = 0; i < 3; i += 1) {
      const cz = -0.26 + i * 0.26;
      couplerCoords.push([-0.8, cz], [0.8, cz]);
    }
    couplerCoords.forEach(([sx, sz]) => {
      dummy.position.set(sx, 0.012, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kit.add('couplers', geometries.couplerStud, materials.brassStandoff, dummy.matrix, false, false);
    });

    for (let i = 0; i < 24; i += 1) {
      const angle = (i / 24) * Math.PI * 2;
      const r = 0.37;
      dummy.position.set(Math.cos(angle) * r, 0.018, Math.sin(angle) * r);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kit.add('smd', geometries.smdCap, materials.ceramicSmd, dummy.matrix, false, false);
    }

    const outboxCoords: Array<[number, number]> = [
      [-0.62, -0.32],
      [0.62, -0.32],
      [-0.62, 0.32],
      [0.62, 0.32]
    ];
    outboxCoords.forEach(([ox, oz]) => {
      dummy.position.set(ox, 0.022, oz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kit.add('outbox', geometries.outboxBlock, materials.steelBrushed, dummy.matrix, false, false);
    });

    const built = kit.buildInto(container);
    return () => {
      built.forEach((m) => container.remove(m));
    };
  }, [geometries, materials]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((geo) => geo.dispose());
    };
  }, [geometries]);

  return (
    <group>
      <mesh geometry={geometries.carrierRim} material={materials.anodizedDark} position={[0, -0.01, 0]} />
      <mesh geometry={geometries.pcbBoard} material={materials.siliconDie} />
      <mesh
        geometry={geometries.outerRing}
        material={materials.copperBus}
        position={[0, 0.026, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <mesh
        geometry={geometries.innerRing}
        material={materials.copperBus}
        position={[0, 0.028, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <mesh geometry={geometries.shuntBar} material={materials.titaniumSatin} position={[0, 0.018, 0]} />
      <mesh
        geometry={geometries.shuntBar}
        material={materials.titaniumSatin}
        position={[0, 0.018, 0]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh geometry={geometries.arbiterHub} material={materials.steelBrushed} position={[0, 0.012, 0]} />
      <group ref={instancedContainerRef} />
    </group>
  );
}
