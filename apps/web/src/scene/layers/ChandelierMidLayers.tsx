import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ChandelierLayerGroupProps } from '../../types/ChandelierLayerGroupProps';
import {
  createCableTubeGeometry,
  createCurvedRibGeometry,
  createHelicalCoilGeometry,
  createToothedDiskGeometry
} from '../core/chandelierGeometry';
import { chamferBox, GeometryKit } from '../core/geometryKit';

export function ChandelierMidLayers({ materials, layerRefs }: ChandelierLayerGroupProps) {
  const layer6InstRef = useRef<THREE.Group | null>(null);
  const layer7InstRef = useRef<THREE.Group | null>(null);
  const layer8InstRef = useRef<THREE.Group | null>(null);
  const layer9InstRef = useRef<THREE.Group | null>(null);
  const layer10InstRef = useRef<THREE.Group | null>(null);
  const layer11InstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const disk1 = createToothedDiskGeometry(0.86, 0.24, 0.052, 48, 0.032);
    const disk1Collar = new THREE.TorusGeometry(0.68, 0.022, 10, 48);
    disk1Collar.rotateX(Math.PI / 2);
    const ferrule = new THREE.CylinderGeometry(0.018, 0.018, 0.072, 8);

    const rfModule = chamferBox(0.18, 0.36, 0.14, 0.01);
    const rfFin = chamferBox(0.2, 0.028, 0.15, 0.004);
    const smaPin = new THREE.CylinderGeometry(0.011, 0.011, 0.07, 8);
    smaPin.rotateZ(Math.PI / 2);
    const upperHelix = createHelicalCoilGeometry(0.125, 0.58, 15, 0.0155, 130, 7);
    const upperHelixCore = new THREE.CylinderGeometry(0.042, 0.042, 0.6, 12);
    const upperRibs = Array.from({ length: 8 }, (_, idx) =>
      createCurvedRibGeometry(0.83, 0.87, 0.64, 0.045, 0.02, (idx / 8) * Math.PI * 2 + 0.2)
    );

    const disk2 = createToothedDiskGeometry(0.9, 0.26, 0.056, 52, 0.034);
    const disk2Collar = new THREE.TorusGeometry(0.72, 0.024, 10, 52);
    disk2Collar.rotateX(Math.PI / 2);

    const frameTop = chamferBox(0.48, 0.055, 0.075, 0.008);
    const frameSide = chamferBox(0.06, 0.56, 0.075, 0.008);
    const frameInnerTrim = chamferBox(0.36, 0.032, 0.055, 0.005);
    const centerHelix = createHelicalCoilGeometry(0.102, 0.58, 16, 0.016, 136, 7);
    const centerHelixCore = new THREE.CylinderGeometry(0.036, 0.036, 0.6, 12);
    const switchModule = chamferBox(0.15, 0.34, 0.13, 0.01);

    const midSCables: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 10; i += 1) {
      const a0 = (i / 10) * Math.PI * 2 + 0.35;
      const a1 = a0 + (i % 2 === 0 ? 0.38 : -0.36);
      const rOuter = 0.58 + (i % 3) * 0.05;
      const rMid = 0.48 + (i % 2) * 0.09;
      midSCables.push(
        createCableTubeGeometry(
          [
            new THREE.Vector3(Math.cos(a0) * rOuter, 0.3, Math.sin(a0) * rOuter),
            new THREE.Vector3(Math.cos((a0 + a1) * 0.5) * rMid, 0.08, Math.sin((a0 + a1) * 0.5) * rMid),
            new THREE.Vector3(Math.cos(a1) * (rOuter - 0.08), -0.12, Math.sin(a1) * (rOuter - 0.08)),
            new THREE.Vector3(Math.cos(a1) * (rOuter - 0.14), -0.3, Math.sin(a1) * (rOuter - 0.14))
          ],
          0.0135,
          18,
          6
        )
      );
    }

    const taperedRibs = Array.from({ length: 10 }, (_, idx) =>
      createCurvedRibGeometry(0.86, 0.74, 0.64, 0.028, 0.02, (idx / 10) * Math.PI * 2 + 0.12)
    );
    const notchedCollar = new THREE.TorusGeometry(0.81, 0.016, 8, 40);
    notchedCollar.rotateX(Math.PI / 2);
    const internalTrunk = new THREE.CylinderGeometry(0.016, 0.016, 0.62, 8);

    const disk3 = createToothedDiskGeometry(0.74, 0.22, 0.05, 42, 0.03);
    const disk3Collar = new THREE.TorusGeometry(0.58, 0.02, 10, 44);
    disk3Collar.rotateX(Math.PI / 2);

    return {
      disk1,
      disk1Collar,
      ferrule,
      rfModule,
      rfFin,
      smaPin,
      upperHelix,
      upperHelixCore,
      upperRibs,
      disk2,
      disk2Collar,
      frameTop,
      frameSide,
      frameInnerTrim,
      centerHelix,
      centerHelixCore,
      switchModule,
      midSCables,
      taperedRibs,
      notchedCollar,
      internalTrunk,
      disk3,
      disk3Collar
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const createdMeshes: THREE.InstancedMesh[] = [];

    if (layer6InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2;
        dummy.position.set(Math.cos(angle) * 0.68, 0, Math.sin(angle) * 0.68);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l6-ferrules', geos.ferrule, materials.goldPolished, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer6InstRef.current));
    }

    if (layer7InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2 + 0.35;
        const r = 0.56;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l7-rf', geos.rfModule, materials.silverBrushed, dummy.matrix);

        for (let k = -1; k <= 1; k += 1) {
          dummy.position.set(Math.cos(angle) * r, k * 0.11, Math.sin(angle) * r);
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          kit.add('l7-rf-fin', geos.rfFin, materials.silverDark, dummy.matrix);
        }

        for (let p = 0; p < 4; p += 1) {
          const py = -0.12 + p * 0.08;
          dummy.position.set(
            Math.cos(angle) * (r + 0.095),
            py,
            Math.sin(angle) * (r + 0.095)
          );
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          kit.add('l7-sma', geos.smaPin, materials.goldPolished, dummy.matrix);
        }
      }

      const helixCoords: Array<[number, number]> = [
        [0.24, 0.22],
        [-0.25, 0.14],
        [0.02, -0.28]
      ];
      for (const [hx, hz] of helixCoords) {
        dummy.position.set(hx, 0, hz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l7-helix', geos.upperHelix, materials.goldPolished, dummy.matrix);
        kit.add('l7-helix-core', geos.upperHelixCore, materials.goldDeep, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer7InstRef.current));
    }

    if (layer8InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 28; i += 1) {
        const angle = (i / 28) * Math.PI * 2;
        dummy.position.set(Math.cos(angle) * 0.72, 0, Math.sin(angle) * 0.72);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l8-ferrules', geos.ferrule, materials.goldPolished, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer8InstRef.current));
    }

    if (layer9InstRef.current) {
      const kit = new GeometryKit();
      const switchAngles = [0.75, 2.38, 3.85, 5.45];
      for (const angle of switchAngles) {
        const r = 0.52;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l9-switches', geos.switchModule, materials.silverBrushed, dummy.matrix);

        for (let p = 0; p < 3; p += 1) {
          const py = -0.09 + p * 0.09;
          dummy.position.set(
            Math.cos(angle) * (r + 0.085),
            py,
            Math.sin(angle) * (r + 0.085)
          );
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          kit.add('l9-sma', geos.smaPin, materials.goldPolished, dummy.matrix);
        }
      }
      createdMeshes.push(...kit.buildInto(layer9InstRef.current));
    }

    if (layer10InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2 + 0.25;
        const r = 0.34;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l10-trunks', geos.internalTrunk, materials.goldSatin, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer10InstRef.current));
    }

    if (layer11InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 20; i += 1) {
        const angle = (i / 20) * Math.PI * 2;
        dummy.position.set(Math.cos(angle) * 0.58, 0, Math.sin(angle) * 0.58);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l11-ferrules', geos.ferrule, materials.goldPolished, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer11InstRef.current));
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
      geos.disk1.dispose();
      geos.disk1Collar.dispose();
      geos.ferrule.dispose();
      geos.rfModule.dispose();
      geos.rfFin.dispose();
      geos.smaPin.dispose();
      geos.upperHelix.dispose();
      geos.upperHelixCore.dispose();
      geos.upperRibs.forEach((g) => g.dispose());
      geos.disk2.dispose();
      geos.disk2Collar.dispose();
      geos.frameTop.dispose();
      geos.frameSide.dispose();
      geos.frameInnerTrim.dispose();
      geos.centerHelix.dispose();
      geos.centerHelixCore.dispose();
      geos.switchModule.dispose();
      geos.midSCables.forEach((g) => g.dispose());
      geos.taperedRibs.forEach((g) => g.dispose());
      geos.notchedCollar.dispose();
      geos.internalTrunk.dispose();
      geos.disk3.dispose();
      geos.disk3Collar.dispose();
    };
  }, [geos]);

  return (
    <>
      <group
        ref={(el) => {
          layerRefs.current[5] = el;
        }}
      >
        <mesh geometry={geos.disk1} material={materials.goldOuterShell} />
        <mesh geometry={geos.disk1Collar} material={materials.goldDeep} position={[0, 0.022, 0]} />
        <group ref={layer6InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[6] = el;
        }}
      >
        {geos.upperRibs.map((ribGeo, idx) => (
          <mesh key={idx} geometry={ribGeo} material={materials.goldRibShell} />
        ))}
        <group ref={layer7InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[7] = el;
        }}
      >
        <mesh geometry={geos.disk2} material={materials.goldOuterShell} />
        <mesh geometry={geos.disk2Collar} material={materials.goldDeep} position={[0, 0.024, 0]} />
        <group ref={layer8InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[8] = el;
        }}
      >
        <group position={[0, 0, 0.46]}>
          <mesh geometry={geos.frameTop} material={materials.goldPolished} position={[0, 0.255, 0]} />
          <mesh geometry={geos.frameTop} material={materials.goldPolished} position={[0, -0.255, 0]} />
          <mesh geometry={geos.frameSide} material={materials.goldPolished} position={[-0.21, 0, 0]} />
          <mesh geometry={geos.frameSide} material={materials.goldPolished} position={[0.21, 0, 0]} />
          <mesh geometry={geos.frameInnerTrim} material={materials.goldDeep} position={[0, 0.21, 0]} />
          <mesh geometry={geos.frameInnerTrim} material={materials.goldDeep} position={[0, -0.21, 0]} />
        </group>
        <group position={[0, 0, -0.46]}>
          <mesh geometry={geos.frameTop} material={materials.goldPolished} position={[0, 0.255, 0]} />
          <mesh geometry={geos.frameTop} material={materials.goldPolished} position={[0, -0.255, 0]} />
          <mesh geometry={geos.frameSide} material={materials.goldPolished} position={[-0.21, 0, 0]} />
          <mesh geometry={geos.frameSide} material={materials.goldPolished} position={[0.21, 0, 0]} />
        </group>
        <mesh geometry={geos.centerHelix} material={materials.goldPolished} />
        <mesh geometry={geos.centerHelixCore} material={materials.goldDeep} />
        {geos.midSCables.map((cableGeo, idx) => (
          <mesh key={idx} geometry={cableGeo} material={materials.cableSlate} />
        ))}
        <group ref={layer9InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[9] = el;
        }}
      >
        {geos.taperedRibs.map((ribGeo, idx) => (
          <mesh key={idx} geometry={ribGeo} material={materials.goldRibShell} />
        ))}
        <mesh geometry={geos.notchedCollar} material={materials.goldDeep} position={[0, 0.08, 0]} />
        <mesh geometry={geos.notchedCollar} material={materials.goldDeep} position={[0, -0.1, 0]} scale={[0.94, 1, 0.94]} />
        <group ref={layer10InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[10] = el;
        }}
      >
        <mesh geometry={geos.disk3} material={materials.goldOuterShell} />
        <mesh geometry={geos.disk3Collar} material={materials.goldDeep} position={[0, 0.02, 0]} />
        <group ref={layer11InstRef} />
      </group>
    </>
  );
}
