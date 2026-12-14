import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ChandelierLayerGroupProps } from '../../types/ChandelierLayerGroupProps';
import {
  createCableTubeGeometry,
  createCurvedRibGeometry,
  createHelicalCoilGeometry,
  createMixingBellGeometry,
  createToothedDiskGeometry
} from '../core/chandelierGeometry';
import { chamferBox, GeometryKit } from '../core/geometryKit';

export function ChandelierLowerLayers({ materials, layerRefs }: ChandelierLayerGroupProps) {
  const layer12InstRef = useRef<THREE.Group | null>(null);
  const layer13InstRef = useRef<THREE.Group | null>(null);
  const layer14InstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const centralThickHelix = createHelicalCoilGeometry(0.145, 0.58, 16, 0.019, 140, 7);
    const centralThickCore = new THREE.CylinderGeometry(0.052, 0.052, 0.6, 12);
    const sideHelix = createHelicalCoilGeometry(0.095, 0.56, 14, 0.014, 120, 6);
    const sideHelixCore = new THREE.CylinderGeometry(0.03, 0.03, 0.58, 10);
    const isolatorBlock = chamferBox(0.14, 0.3, 0.11, 0.008);
    const smaPin = new THREE.CylinderGeometry(0.009, 0.009, 0.055, 8);
    smaPin.rotateZ(Math.PI / 2);

    const lowerRibs = Array.from({ length: 8 }, (_, idx) =>
      createCurvedRibGeometry(0.71, 0.54, 0.6, 0.022, 0.018, (idx / 8) * Math.PI * 2 + 0.18)
    );

    const disk4 = createToothedDiskGeometry(0.55, 0.16, 0.046, 34, 0.026);
    const disk4Collar = new THREE.TorusGeometry(0.42, 0.018, 10, 36);
    disk4Collar.rotateX(Math.PI / 2);
    const microPin = new THREE.CylinderGeometry(0.014, 0.014, 0.055, 8);

    const readoutPod = chamferBox(0.125, 0.22, 0.105, 0.008);
    const podPin = new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8);
    podPin.rotateZ(Math.PI / 2);

    const mixingBell = createMixingBellGeometry();
    const bellRing = new THREE.TorusGeometry(0.245, 0.014, 10, 36);
    bellRing.rotateX(Math.PI / 2);

    const uLoops: THREE.BufferGeometry[] = [];
    const loopCount = 18;
    for (let i = 0; i < loopCount; i += 1) {
      const a0 = (i / loopCount) * Math.PI * 2;
      const a1 = a0 + 0.42 + (i % 3) * 0.12;
      const aMid = (a0 + a1) * 0.5;
      const rTop0 = 0.36 + (i % 3) * 0.045;
      const rTop1 = 0.28 + ((i + 1) % 3) * 0.04;
      const rBottom = 0.18 + (i % 4) * 0.055;
      const dipY = -0.22 - (i % 3) * 0.045;

      uLoops.push(
        createCableTubeGeometry(
          [
            new THREE.Vector3(Math.cos(a0) * rTop0, 0.42, Math.sin(a0) * rTop0),
            new THREE.Vector3(Math.cos(a0) * (rTop0 + 0.04), 0.12, Math.sin(a0) * (rTop0 + 0.04)),
            new THREE.Vector3(Math.cos(aMid) * rBottom, dipY, Math.sin(aMid) * rBottom),
            new THREE.Vector3(Math.cos(a1) * (rTop1 + 0.03), 0.1, Math.sin(a1) * (rTop1 + 0.03)),
            new THREE.Vector3(Math.cos(a1) * rTop1, 0.4, Math.sin(a1) * rTop1)
          ],
          0.0125,
          22,
          6
        )
      );
    }

    return {
      centralThickHelix,
      centralThickCore,
      sideHelix,
      sideHelixCore,
      isolatorBlock,
      smaPin,
      lowerRibs,
      disk4,
      disk4Collar,
      microPin,
      readoutPod,
      podPin,
      mixingBell,
      bellRing,
      uLoops
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const createdMeshes: THREE.InstancedMesh[] = [];

    if (layer12InstRef.current) {
      const kit = new GeometryKit();
      const sideCoords: Array<[number, number]> = [
        [0.24, -0.1],
        [-0.23, 0.12]
      ];
      for (const [hx, hz] of sideCoords) {
        dummy.position.set(hx, 0, hz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l12-side-helix', geos.sideHelix, materials.goldSatin, dummy.matrix);
        kit.add('l12-side-core', geos.sideHelixCore, materials.goldDeep, dummy.matrix);
      }

      for (let i = 0; i < 4; i += 1) {
        const angle = (i / 4) * Math.PI * 2 + 0.65;
        const r = 0.42;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l12-isolators', geos.isolatorBlock, materials.silverBrushed, dummy.matrix);

        for (let p = 0; p < 3; p += 1) {
          const py = -0.08 + p * 0.08;
          dummy.position.set(
            Math.cos(angle) * (r + 0.075),
            py,
            Math.sin(angle) * (r + 0.075)
          );
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          kit.add('l12-sma', geos.smaPin, materials.goldPolished, dummy.matrix);
        }
      }
      createdMeshes.push(...kit.buildInto(layer12InstRef.current));
    }

    if (layer13InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 16; i += 1) {
        const angle = (i / 16) * Math.PI * 2;
        dummy.position.set(Math.cos(angle) * 0.42, 0, Math.sin(angle) * 0.42);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l13-pins', geos.microPin, materials.goldPolished, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer13InstRef.current));
    }

    if (layer14InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 4; i += 1) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const r = 0.3;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l14-pods', geos.readoutPod, materials.silverBrushed, dummy.matrix);

        for (let p = 0; p < 2; p += 1) {
          const py = -0.045 + p * 0.09;
          dummy.position.set(
            Math.cos(angle) * (r + 0.07),
            py,
            Math.sin(angle) * (r + 0.07)
          );
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          kit.add('l14-pins', geos.podPin, materials.goldPolished, dummy.matrix);
        }
      }
      createdMeshes.push(...kit.buildInto(layer14InstRef.current));
    }

    return () => {
      createdMeshes.forEach((mesh) => {
        mesh.parent?.remove(mesh);
        mesh.dispose();
      });
    };
  }, [geos, materials]);

  useEffect(() => {
    return () => {
      geos.centralThickHelix.dispose();
      geos.centralThickCore.dispose();
      geos.sideHelix.dispose();
      geos.sideHelixCore.dispose();
      geos.isolatorBlock.dispose();
      geos.smaPin.dispose();
      geos.lowerRibs.forEach((g) => g.dispose());
      geos.disk4.dispose();
      geos.disk4Collar.dispose();
      geos.microPin.dispose();
      geos.readoutPod.dispose();
      geos.podPin.dispose();
      geos.mixingBell.dispose();
      geos.bellRing.dispose();
      geos.uLoops.forEach((g) => g.dispose());
    };
  }, [geos]);

  return (
    <>
      <group
        ref={(el) => {
          layerRefs.current[11] = el;
        }}
      >
        <mesh geometry={geos.centralThickHelix} material={materials.goldPolished} />
        <mesh geometry={geos.centralThickCore} material={materials.goldDeep} />
        {geos.lowerRibs.map((ribGeo, idx) => (
          <mesh key={idx} geometry={ribGeo} material={materials.goldRibShell} />
        ))}
        <group ref={layer12InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[12] = el;
        }}
      >
        <mesh geometry={geos.disk4} material={materials.goldOuterShell} />
        <mesh geometry={geos.disk4Collar} material={materials.goldDeep} position={[0, 0.018, 0]} />
        <group ref={layer13InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[13] = el;
        }}
      >
        <group ref={layer14InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[14] = el;
        }}
      >
        <mesh geometry={geos.mixingBell} material={materials.goldPolished} />
        <mesh geometry={geos.bellRing} material={materials.goldDeep} position={[0, -0.12, 0]} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[15] = el;
        }}
      >
        {geos.uLoops.map((loopGeo, idx) => (
          <mesh key={idx} geometry={loopGeo} material={materials.cableSlate} />
        ))}
      </group>
    </>
  );
}
