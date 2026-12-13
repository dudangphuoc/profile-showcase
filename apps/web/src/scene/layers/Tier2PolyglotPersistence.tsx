import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { spatialStore } from '../../store/spatialStore';
import type { LayerCommonProps } from '../../types/LayerCommonProps';
import { chamferBox, GeometryKit, lathe } from '../core/geometryKit';

const QUADRANT_COORDS: Array<[number, number]> = [
  [-0.44, -0.25],
  [0.44, -0.25],
  [-0.44, 0.25],
  [0.44, 0.25]
];

export function Tier2PolyglotPersistence({ materials }: LayerCommonProps) {
  const staticVaultsRef = useRef<THREE.Group | null>(null);
  const frontVaultRowRef = useRef<THREE.Group | null>(null);
  const t2bGroupRef = useRef<THREE.Group | null>(null);
  const quadCapRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);

  const geometries = useMemo(() => {
    const carrierPlate = chamferBox(1.82, 0.02, 1.24, 0.005);
    const alignCollar = lathe(
      [
        [0.027, -0.014],
        [0.027, 0.02],
        [0.019, 0.028],
        [0.014, 0.028],
        [0.014, -0.014]
      ],
      16
    );
    const vaultBody = chamferBox(0.215, 0.052, 0.142, 0.005);
    const vaultCap = chamferBox(0.195, 0.012, 0.122, 0.003);
    const vaultPin = chamferBox(0.15, 0.008, 0.02, 0.002);
    const slotGuide = chamferBox(0.23, 0.008, 0.155, 0.002);

    const quadBase = chamferBox(0.76, 0.024, 0.42, 0.005);
    const quadDie = chamferBox(0.56, 0.014, 0.28, 0.003);
    const quadBus = chamferBox(0.66, 0.008, 0.024, 0.002);
    const quadPlate = chamferBox(0.72, 0.014, 0.38, 0.004);
    const quadBadge = chamferBox(0.16, 0.008, 0.022, 0.002);

    return {
      carrierPlate,
      alignCollar,
      vaultBody,
      vaultCap,
      vaultPin,
      slotGuide,
      quadBase,
      quadDie,
      quadBus,
      quadPlate,
      quadBadge
    };
  }, []);

  useLayoutEffect(() => {
    if (frontVaultRowRef.current) {
      frontVaultRowRef.current.position.set(0, 0, 0);
    }
    QUADRANT_COORDS.forEach(([qx, qz], idx) => {
      const ref = quadCapRefs.current[idx];
      if (ref) {
        ref.position.set(qx, 0.125, qz);
      }
    });
  }, []);

  useEffect(() => {
    const staticContainer = staticVaultsRef.current;
    const frontContainer = frontVaultRowRef.current;
    if (!staticContainer || !frontContainer) {
      return;
    }

    const staticKit = new GeometryKit();
    const frontKit = new GeometryKit();
    const dummy = new THREE.Object3D();

    const collarCoords: Array<[number, number]> = [
      [-0.86, -0.58],
      [0.86, -0.58],
      [-0.86, 0.58],
      [0.86, 0.58],
      [-0.86, 0],
      [0.86, 0],
      [0, -0.58],
      [0, 0.58]
    ];
    collarCoords.forEach(([cx, cz]) => {
      dummy.position.set(cx, 0, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      staticKit.add('collars', geometries.alignCollar, materials.steelBrushed, dummy.matrix, false, false);
    });

    for (let col = 0; col < 6; col += 1) {
      for (let row = 0; row < 6; row += 1) {
        const vx = -0.65 + col * 0.26;
        const vz = -0.45 + row * 0.18;
        const isFrontRow = row === 5;
        const targetKit = isFrontRow ? frontKit : staticKit;

        if (isFrontRow) {
          dummy.position.set(vx, 0.012, vz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          staticKit.add('slotGuide', geometries.slotGuide, materials.anodizedDark, dummy.matrix, false, false);
        }

        dummy.position.set(vx, 0.04, vz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        targetKit.add('vaultBody', geometries.vaultBody, materials.anodizedGraphite, dummy.matrix, false, false);

        dummy.position.set(vx, 0.072, vz);
        dummy.updateMatrix();
        targetKit.add('vaultCap', geometries.vaultCap, materials.titaniumSatin, dummy.matrix, false, false);

        dummy.position.set(vx, 0.018, vz + 0.07);
        dummy.updateMatrix();
        targetKit.add('vaultPin', geometries.vaultPin, materials.copperBus, dummy.matrix, false, false);
      }
    }

    const builtStatic = staticKit.buildInto(staticContainer);
    const builtFront = frontKit.buildInto(frontContainer);
    return () => {
      builtStatic.forEach((m) => staticContainer.remove(m));
      builtFront.forEach((m) => frontContainer.remove(m));
    };
  }, [geometries, materials]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((geo) => geo.dispose());
    };
  }, [geometries]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = spatialStore.reducedMotion ? 1 : 1 - Math.exp(-15 * dt);
    let moving = false;

    const step = (curr: number, target: number): number => {
      if (Math.abs(target - curr) < 0.002 || alpha >= 1) {
        return target;
      }
      moving = true;
      return THREE.MathUtils.lerp(curr, target, alpha);
    };

    if (frontVaultRowRef.current) {
      const targetLift = spatialStore.vaultLift * 0.095;
      frontVaultRowRef.current.position.y = step(frontVaultRowRef.current.position.y, targetLift);
    }

    if (t2bGroupRef.current) {
      const showT2b = spatialStore.activeSession !== 2;
      if (t2bGroupRef.current.visible !== showT2b) {
        t2bGroupRef.current.visible = showT2b;
        moving = true;
      }
    }

    const split = spatialStore.quadrantSplit;
    QUADRANT_COORDS.forEach(([qx, qz], idx) => {
      const cap = quadCapRefs.current[idx];
      if (!cap) {
        return;
      }
      const rx = qx + Math.sign(qx) * split * 0.055;
      const rz = qz + Math.sign(qz) * split * 0.04;
      const ry = 0.125 + split * 0.078;
      cap.position.x = step(cap.position.x, rx);
      cap.position.y = step(cap.position.y, ry);
      cap.position.z = step(cap.position.z, rz);
    });

    if (moving) {
      invalidate();
    }
  });

  return (
    <group>
      <mesh geometry={geometries.carrierPlate} material={materials.anodizedDark} />
      <group ref={staticVaultsRef} />
      <group ref={frontVaultRowRef} />

      <group ref={t2bGroupRef}>
        {QUADRANT_COORDS.map(([qx, qz], idx) => (
          <group key={`base-${idx}`} position={[qx, 0.095, qz]}>
            <mesh geometry={geometries.quadBase} material={materials.anodizedGraphite} />
            <mesh geometry={geometries.quadDie} material={materials.siliconDie} position={[0, 0.015, 0]} />
            <mesh geometry={geometries.quadBus} material={materials.copperBus} position={[0, 0.014, 0.17]} />
          </group>
        ))}

        {QUADRANT_COORDS.map((_coord, idx) => (
          <group
            key={`cap-${idx}`}
            ref={(el) => {
              quadCapRefs.current[idx] = el;
            }}
          >
            <mesh geometry={geometries.quadPlate} material={materials.steelBrushed} />
            <mesh
              geometry={geometries.quadBadge}
              material={idx === 0 ? materials.amberFilament : materials.titaniumSatin}
              position={[0, 0.008, 0.155]}
            />
          </group>
        ))}
      </group>
    </group>
  );
}
