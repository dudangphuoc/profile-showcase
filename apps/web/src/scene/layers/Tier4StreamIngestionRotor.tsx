import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { spatialStore } from '../../store/spatialStore';
import type { LayerCommonProps } from '../../types/LayerCommonProps';
import { chamferBox, GeometryKit, lathe } from '../core/geometryKit';

export function Tier4StreamIngestionRotor({ materials }: LayerCommonProps) {
  const staticContainerRef = useRef<THREE.Group | null>(null);
  const frontFinBankRef = useRef<THREE.Group | null>(null);

  const geometries = useMemo(() => {
    const pcbBoard = chamferBox(1.76, 0.022, 1.18, 0.005);
    const frameRim = chamferBox(1.8, 0.016, 1.22, 0.004);
    const collectorCollar = lathe(
      [
        [0.24, 0],
        [0.24, 0.022],
        [0.21, 0.028],
        [0.21, 0.072],
        [0.175, 0.088],
        [0.13, 0.088],
        [0.13, 0.036],
        [0.09, 0.036]
      ],
      32
    );
    const centralCap = lathe(
      [
        [0.11, 0],
        [0.11, 0.042],
        [0.095, 0.056],
        [0.02, 0.056],
        [0.001, 0.048]
      ],
      24
    );
    const inductorCore = chamferBox(0.068, 0.036, 0.068, 0.007);
    const inductorWinding = new THREE.TorusGeometry(0.036, 0.012, 10, 22);
    const transceiverFin = chamferBox(0.16, 0.056, 0.012, 0.002);

    const conduitCurves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.76, 0.036, -0.42),
        new THREE.Vector3(-0.48, 0.064, -0.34),
        new THREE.Vector3(-0.22, 0.05, -0.14)
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.76, 0.036, -0.42),
        new THREE.Vector3(0.48, 0.064, -0.34),
        new THREE.Vector3(0.22, 0.05, -0.14)
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.76, 0.036, 0.42),
        new THREE.Vector3(-0.48, 0.064, 0.34),
        new THREE.Vector3(-0.22, 0.05, 0.14)
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.76, 0.036, 0.42),
        new THREE.Vector3(0.48, 0.064, 0.34),
        new THREE.Vector3(0.22, 0.05, 0.14)
      ])
    ];
    const conduits = conduitCurves.map((curve) => new THREE.TubeGeometry(curve, 20, 0.015, 10, false));

    return {
      pcbBoard,
      frameRim,
      collectorCollar,
      centralCap,
      inductorCore,
      inductorWinding,
      transceiverFin,
      conduits
    };
  }, []);

  useLayoutEffect(() => {
    if (frontFinBankRef.current) {
      frontFinBankRef.current.position.set(0, 0, 0);
    }
  }, []);

  useEffect(() => {
    const staticContainer = staticContainerRef.current;
    const frontContainer = frontFinBankRef.current;
    if (!staticContainer || !frontContainer) {
      return;
    }

    const staticKit = new GeometryKit();
    const frontKit = new GeometryKit();
    const dummy = new THREE.Object3D();

    for (let i = 0; i < 24; i += 1) {
      const ring = i < 12 ? 0 : 1;
      const idx = i % 12;
      const angle = (idx / 12) * Math.PI * 2 + ring * 0.26;
      const radius = ring === 0 ? 0.32 : 0.47;
      const ix = Math.cos(angle) * radius;
      const iz = Math.sin(angle) * radius;

      dummy.position.set(ix, 0.03, iz);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      staticKit.add('inductorCores', geometries.inductorCore, materials.anodizedGraphite, dummy.matrix, false, false);

      dummy.position.set(ix, 0.042, iz);
      dummy.rotation.set(Math.PI / 2, 0, angle);
      dummy.updateMatrix();
      staticKit.add('inductorWindings', geometries.inductorWinding, materials.copperBus, dummy.matrix, false, false);
    }

    const bankPositions: Array<{ x: number; z: number; isFront: boolean }> = [
      { x: -0.72, z: -0.25, isFront: false },
      { x: -0.72, z: 0.25, isFront: false },
      { x: 0.72, z: -0.25, isFront: false },
      { x: 0.72, z: 0.25, isFront: true }
    ];
    bankPositions.forEach((bank) => {
      const targetKit = bank.isFront ? frontKit : staticKit;
      for (let f = 0; f < 20; f += 1) {
        const zOffset = -0.19 + f * 0.02;
        dummy.position.set(bank.x, 0.042, bank.z + zOffset);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        targetKit.add('transceiverFins', geometries.transceiverFin, materials.titaniumSatin, dummy.matrix, false, false);
      }
    });

    const builtStatic = staticKit.buildInto(staticContainer);
    const builtFront = frontKit.buildInto(frontContainer);
    return () => {
      builtStatic.forEach((m) => staticContainer.remove(m));
      builtFront.forEach((m) => frontContainer.remove(m));
    };
  }, [geometries, materials]);

  useEffect(() => {
    return () => {
      geometries.pcbBoard.dispose();
      geometries.frameRim.dispose();
      geometries.collectorCollar.dispose();
      geometries.centralCap.dispose();
      geometries.inductorCore.dispose();
      geometries.inductorWinding.dispose();
      geometries.transceiverFin.dispose();
      geometries.conduits.forEach((c) => c.dispose());
    };
  }, [geometries]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = spatialStore.reducedMotion ? 1 : 1 - Math.exp(-15 * dt);
    if (!frontFinBankRef.current) {
      return;
    }
    const targetY = spatialStore.finLift * 0.075;
    const diff = Math.abs(targetY - frontFinBankRef.current.position.y);
    if (diff < 0.002 || alpha >= 1) {
      frontFinBankRef.current.position.y = targetY;
      return;
    }
    frontFinBankRef.current.position.y = THREE.MathUtils.lerp(
      frontFinBankRef.current.position.y,
      targetY,
      alpha
    );
    invalidate();
  });

  return (
    <group>
      <mesh geometry={geometries.frameRim} material={materials.anodizedDark} position={[0, -0.012, 0]} />
      <mesh geometry={geometries.pcbBoard} material={materials.siliconDie} />
      <mesh geometry={geometries.collectorCollar} material={materials.steelBrushed} position={[0, 0.012, 0]} />
      <mesh geometry={geometries.centralCap} material={materials.titaniumSatin} position={[0, 0.042, 0]} />
      {geometries.conduits.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={materials.copperBus} />
      ))}
      <group ref={staticContainerRef} />
      <group ref={frontFinBankRef} />
    </group>
  );
}
