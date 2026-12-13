import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { spatialStore } from '../../store/spatialStore';
import type { LayerCommonProps } from '../../types/LayerCommonProps';
import { chamferBox, GeometryKit, lathe, sweep } from '../core/geometryKit';

const SLAB_BASE_X = [-0.46, 0, 0.46];

export function Tier6HybridGroundingMatrix({ materials }: LayerCommonProps) {
  const instancedContainerRef = useRef<THREE.Group | null>(null);
  const slabRefs = useRef<Array<THREE.Group | null>>([null, null, null]);

  const geometries = useMemo(() => {
    const hw = 0.87;
    const hd = 0.6;
    const c = 0.07;
    const path: Array<[number, number]> = [
      [-hw + c, -hd],
      [hw - c, -hd],
      [hw, -hd + c],
      [hw, hd - c],
      [hw - c, hd],
      [-hw + c, hd],
      [-hw, hd - c],
      [-hw, -hd + c]
    ];
    const profile: Array<[number, number]> = [
      [-0.04, -0.026],
      [0.04, -0.026],
      [0.05, -0.012],
      [0.05, 0.024],
      [0.036, 0.036],
      [-0.036, 0.036],
      [-0.04, 0.022]
    ];

    const carrierFrame = sweep(profile, path, { closed: true, y: 0 });
    const glassPlate = chamferBox(0.42, 0.01, 0.86, 0.002);
    const glassEtchPlane = new THREE.PlaneGeometry(0.4, 0.84);
    const glassClamp = chamferBox(0.036, 0.046, 0.14, 0.004);
    const vernierBezel = lathe(
      [
        [0.44, 0],
        [0.44, 0.024],
        [0.425, 0.034],
        [0.37, 0.034],
        [0.37, 0.016],
        [0.39, 0.006],
        [0.39, 0]
      ],
      64
    );
    const tick = chamferBox(0.004, 0.006, 0.026, 0.001);
    const amberIndex = chamferBox(0.01, 0.01, 0.044, 0.002);

    return {
      carrierFrame,
      glassPlate,
      glassEtchPlane,
      glassClamp,
      vernierBezel,
      tick,
      amberIndex
    };
  }, []);

  useLayoutEffect(() => {
    SLAB_BASE_X.forEach((baseX, idx) => {
      const grp = slabRefs.current[idx];
      if (grp) {
        grp.position.set(baseX, 0.042, 0);
        grp.rotation.set(0, 0, idx === 1 ? 0.14 : -0.14);
      }
    });
  }, []);

  useEffect(() => {
    const container = instancedContainerRef.current;
    if (!container) {
      return;
    }

    const kit = new GeometryKit();
    const dummy = new THREE.Object3D();

    for (let i = 0; i < 72; i += 1) {
      const angle = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const r = 0.402;
      dummy.position.set(Math.cos(angle) * r, 0.038, Math.sin(angle) * r);
      dummy.rotation.set(0, -angle + Math.PI / 2, 0);
      dummy.scale.set(major ? 1.5 : 1, 1, major ? 1.45 : 0.85);
      dummy.updateMatrix();
      kit.add('ticks', geometries.tick, materials.titaniumSatin, dummy.matrix, false, false);
    }

    const built = kit.buildInto(container);
    return () => {
      built.forEach((m) => container.remove(m));
    };
  }, [geometries, materials]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = spatialStore.reducedMotion ? 1 : 1 - Math.exp(-15 * dt);
    const fan = spatialStore.slabFan;
    let moving = false;

    const step = (curr: number, target: number): number => {
      if (Math.abs(target - curr) < 0.002 || alpha >= 1) {
        return target;
      }
      moving = true;
      return THREE.MathUtils.lerp(curr, target, alpha);
    };

    SLAB_BASE_X.forEach((baseX, idx) => {
      const grp = slabRefs.current[idx];
      if (!grp) {
        return;
      }
      const lateralDir = idx - 1;
      const targetX = baseX + lateralDir * fan * 0.14;
      const targetY = 0.042 + fan * (0.035 + idx * 0.065);
      const targetRotZ = (idx === 1 ? 0.14 : -0.14) + lateralDir * fan * 0.16;
      grp.position.x = step(grp.position.x, targetX);
      grp.position.y = step(grp.position.y, targetY);
      grp.rotation.z = step(grp.rotation.z, targetRotZ);
    });

    if (moving) {
      invalidate();
    }
  });

  return (
    <group>
      <mesh geometry={geometries.carrierFrame} material={materials.anodizedGraphite} />
      <mesh geometry={geometries.vernierBezel} material={materials.steelBrushed} position={[0, 0.004, 0]} />
      <mesh geometry={geometries.amberIndex} material={materials.amberFilament} position={[0, 0.04, 0.402]} />

      {SLAB_BASE_X.map((_xPos, idx) => (
        <group
          key={idx}
          ref={(el) => {
            slabRefs.current[idx] = el;
          }}
        >
          <mesh geometry={geometries.glassPlate} material={materials.opticalSlab} />
          <mesh
            geometry={geometries.glassEtchPlane}
            material={materials.opticalSlabEtched}
            position={[0, 0.007, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
          <mesh geometry={geometries.glassClamp} material={materials.titaniumSatin} position={[0, -0.006, -0.44]} />
          <mesh geometry={geometries.glassClamp} material={materials.titaniumSatin} position={[0, -0.006, 0.44]} />
        </group>
      ))}

      <group ref={instancedContainerRef} />
    </group>
  );
}
