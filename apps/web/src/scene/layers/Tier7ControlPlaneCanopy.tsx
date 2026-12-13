import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { spatialStore } from '../../store/spatialStore';
import type { LayerCommonProps } from '../../types/LayerCommonProps';
import { chamferBox, GeometryKit, lathe, sweep } from '../core/geometryKit';

const CARTRIDGE_SLOTS: Array<{ side: -1 | 1; z: number }> = [
  { side: -1, z: -0.34 },
  { side: -1, z: 0 },
  { side: -1, z: 0.34 },
  { side: 1, z: -0.34 },
  { side: 1, z: 0 },
  { side: 1, z: 0.34 }
];

const LOCK_COORDS: Array<[number, number]> = [
  [-0.86, -0.57],
  [0.86, -0.57],
  [-0.86, 0.57],
  [0.86, 0.57]
];

export function Tier7ControlPlaneCanopy({ materials }: LayerCommonProps) {
  const staticT7aRef = useRef<THREE.Group | null>(null);
  const staticT7bRef = useRef<THREE.Group | null>(null);
  const canopyGroupRef = useRef<THREE.Group | null>(null);
  const cartridgeRefs = useRef<Array<THREE.Group | null>>([null, null, null, null, null, null]);
  const camLockRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);

  const geometries = useMemo(() => {
    const hwA = 0.9;
    const hdA = 0.62;
    const cA = 0.075;
    const railPath: Array<[number, number]> = [
      [-hwA + cA, -hdA],
      [hwA - cA, -hdA],
      [hwA, -hdA + cA],
      [hwA, hdA - cA],
      [hwA - cA, hdA],
      [-hwA + cA, hdA],
      [-hwA, hdA - cA],
      [-hwA, -hdA + cA]
    ];
    const railProfile: Array<[number, number]> = [
      [-0.036, -0.022],
      [0.036, -0.022],
      [0.046, -0.008],
      [0.046, 0.022],
      [0.032, 0.032],
      [-0.032, 0.032],
      [-0.036, 0.018]
    ];
    const contractRail = sweep(railProfile, railPath, { closed: true, y: 0 });
    const cartridgeBody = chamferBox(0.32, 0.046, 0.24, 0.006);
    const cartridgeEdge = chamferBox(0.028, 0.014, 0.2, 0.002);
    const cartridgeCap = chamferBox(0.28, 0.01, 0.2, 0.003);
    const policyDial = lathe(
      [
        [0.24, 0],
        [0.24, 0.022],
        [0.21, 0.038],
        [0.14, 0.038],
        [0.12, 0.056],
        [0.04, 0.056],
        [0.001, 0.048]
      ],
      32
    );
    const dialNotch = chamferBox(0.006, 0.008, 0.028, 0.001);
    const dialAmber = chamferBox(0.014, 0.01, 0.058, 0.002);

    const hwB = 0.96;
    const hdB = 0.68;
    const cB = 0.095;
    const cowlPath: Array<[number, number]> = [
      [-hwB + cB, -hdB],
      [hwB - cB, -hdB],
      [hwB, -hdB + cB],
      [hwB, hdB - cB],
      [hwB - cB, hdB],
      [-hwB + cB, hdB],
      [-hwB, hdB - cB],
      [-hwB, -hdB + cB]
    ];
    const cowlProfile: Array<[number, number]> = [
      [-0.08, -0.055],
      [0.065, -0.055],
      [0.08, -0.032],
      [0.08, 0.048],
      [0.042, 0.088],
      [-0.08, 0.088]
    ];
    const unibodyCowl = sweep(cowlProfile, cowlPath, { closed: true, y: 0 });
    const topDeck = chamferBox(0.32, 0.032, 1.26, 0.006);
    const louverBlade = chamferBox(1.18, 0.008, 0.036, 0.0015);
    const camLockBody = lathe(
      [
        [0.034, 0],
        [0.034, 0.012],
        [0.026, 0.022],
        [0.016, 0.022],
        [0.016, 0.008],
        [0.002, 0.008]
      ],
      18
    );
    const camLockKey = chamferBox(0.048, 0.008, 0.01, 0.002);
    const specBadge = chamferBox(0.34, 0.01, 0.055, 0.002);
    const amberStatus = chamferBox(0.052, 0.008, 0.008, 0.001);

    return {
      contractRail,
      cartridgeBody,
      cartridgeEdge,
      cartridgeCap,
      policyDial,
      dialNotch,
      dialAmber,
      unibodyCowl,
      topDeck,
      louverBlade,
      camLockBody,
      camLockKey,
      specBadge,
      amberStatus
    };
  }, []);

  useLayoutEffect(() => {
    if (canopyGroupRef.current) {
      canopyGroupRef.current.position.set(0, 0.14, 0);
    }
    CARTRIDGE_SLOTS.forEach((slot, idx) => {
      const grp = cartridgeRefs.current[idx];
      if (grp) {
        grp.position.set(slot.side * 0.62, 0.02, slot.z);
      }
    });
    LOCK_COORDS.forEach(([lx, lz], idx) => {
      const lock = camLockRefs.current[idx];
      if (lock) {
        lock.position.set(lx, 0.088, lz);
        lock.rotation.set(0, 0, 0);
      }
    });
  }, []);

  useEffect(() => {
    const t7a = staticT7aRef.current;
    const t7b = staticT7bRef.current;
    if (!t7a || !t7b) {
      return;
    }

    const kitA = new GeometryKit();
    const kitB = new GeometryKit();
    const dummy = new THREE.Object3D();

    for (let i = 0; i < 24; i += 1) {
      const angle = (i / 24) * Math.PI * 2;
      const r = 0.185;
      dummy.position.set(Math.cos(angle) * r, 0.042, Math.sin(angle) * r);
      dummy.rotation.set(0, -angle + Math.PI / 2, 0);
      dummy.scale.set(1, 1, i % 4 === 0 ? 1.4 : 0.9);
      dummy.updateMatrix();
      kitA.add('notches', geometries.dialNotch, materials.brassStandoff, dummy.matrix, false, false);
    }

    for (let i = 0; i < 28; i += 1) {
      const lz = -0.52 + i * 0.0385;
      dummy.position.set(0, 0.066, lz);
      dummy.rotation.set(0.54, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kitB.add('louvers', geometries.louverBlade, materials.shroudShell, dummy.matrix, false, false);
    }

    const builtA = kitA.buildInto(t7a);
    const builtB = kitB.buildInto(t7b);
    return () => {
      builtA.forEach((m) => t7a.remove(m));
      builtB.forEach((m) => t7b.remove(m));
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
    const seat = spatialStore.cartridgeSeat;
    const lockClose = spatialStore.camLockClose;
    const session = spatialStore.activeSession;
    const manualExplode = spatialStore.manualExplode;
    let moving = false;

    const step = (curr: number, target: number): number => {
      if (Math.abs(target - curr) < 0.002 || alpha >= 1) {
        return target;
      }
      moving = true;
      return THREE.MathUtils.lerp(curr, target, alpha);
    };

    CARTRIDGE_SLOTS.forEach((slot, idx) => {
      const grp = cartridgeRefs.current[idx];
      if (!grp) {
        return;
      }
      const targetX = slot.side * THREE.MathUtils.lerp(0.76, 0.56, seat);
      grp.position.x = step(grp.position.x, targetX);
    });

    if (canopyGroupRef.current) {
      let targetCanopyOffsetY = 0.09;
      if (manualExplode !== null && manualExplode > 0.01) {
        targetCanopyOffsetY = 0.24 * manualExplode;
      } else if (session === 11) {
        targetCanopyOffsetY = 1.45;
      } else if (session === 12) {
        targetCanopyOffsetY = 0.22;
      } else if (session === 13) {
        targetCanopyOffsetY = 0.06;
      } else {
        targetCanopyOffsetY = 0.16;
      }
      canopyGroupRef.current.position.y = step(canopyGroupRef.current.position.y, targetCanopyOffsetY);
    }

    LOCK_COORDS.forEach((_coord, idx) => {
      const lock = camLockRefs.current[idx];
      if (!lock) {
        return;
      }
      const targetRotY = lockClose * (Math.PI / 2);
      lock.rotation.y = step(lock.rotation.y, targetRotY);
    });

    if (moving) {
      invalidate();
    }
  });

  return (
    <group>
      <group>
        <mesh geometry={geometries.contractRail} material={materials.anodizedGraphite} />
        <mesh geometry={geometries.policyDial} material={materials.steelBrushed} position={[0, 0.005, 0]} />
        <mesh geometry={geometries.dialAmber} material={materials.amberFilament} position={[0, 0.06, 0.075]} />
        {CARTRIDGE_SLOTS.map((slot, idx) => (
          <group
            key={idx}
            ref={(el) => {
              cartridgeRefs.current[idx] = el;
            }}
          >
            <mesh geometry={geometries.cartridgeBody} material={materials.anodizedGraphite} />
            <mesh geometry={geometries.cartridgeCap} material={materials.titaniumSatin} position={[0, 0.026, 0]} />
            <mesh
              geometry={geometries.cartridgeEdge}
              material={materials.copperBus}
              position={[-slot.side * 0.165, 0, 0]}
            />
          </group>
        ))}
        <group ref={staticT7aRef} />
      </group>

      <group ref={canopyGroupRef}>
        <mesh geometry={geometries.unibodyCowl} material={materials.cowlShell} />
        <mesh geometry={geometries.topDeck} material={materials.cowlShell} position={[-0.76, 0.072, 0]} />
        <mesh geometry={geometries.topDeck} material={materials.cowlShell} position={[0.76, 0.072, 0]} />
        <mesh geometry={geometries.specBadge} material={materials.titaniumSatin} position={[0, 0.089, 0.635]} />
        <mesh geometry={geometries.amberStatus} material={materials.amberFilament} position={[0.24, 0.089, 0.635]} />
        {LOCK_COORDS.map((_coord, idx) => (
          <group
            key={idx}
            ref={(el) => {
              camLockRefs.current[idx] = el;
            }}
          >
            <mesh geometry={geometries.camLockBody} material={materials.titaniumSatin} />
            <mesh geometry={geometries.camLockKey} material={materials.brassStandoff} position={[0, 0.024, 0]} />
          </group>
        ))}
        <group ref={staticT7bRef} />
      </group>
    </group>
  );
}
