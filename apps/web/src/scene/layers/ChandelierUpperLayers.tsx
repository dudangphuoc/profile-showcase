import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ChandelierLayerGroupProps } from '../../types/ChandelierLayerGroupProps';
import {
  createCableTubeGeometry,
  createCrownFlangeGeometry,
  createSteppedCollarGeometry
} from '../core/chandelierGeometry';
import { chamferBox, GeometryKit } from '../core/geometryKit';

export function ChandelierUpperLayers({ materials, layerRefs }: ChandelierLayerGroupProps) {
  const layer2InstRef = useRef<THREE.Group | null>(null);
  const layer3InstRef = useRef<THREE.Group | null>(null);
  const layer4InstRef = useRef<THREE.Group | null>(null);
  const layer5InstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const crownOuter = createCrownFlangeGeometry();
    const crownCap = new THREE.CylinderGeometry(1.02, 1.02, 0.12, 48);
    const crownInnerRing = new THREE.TorusGeometry(1.06, 0.022, 10, 48);
    crownInnerRing.rotateX(Math.PI / 2);

    const silverCollar = createSteppedCollarGeometry(1.15, 0.92, 0.11);
    const silverInnerLip = new THREE.CylinderGeometry(0.95, 0.95, 0.09, 48);
    const fastenerBolt = new THREE.CylinderGeometry(0.018, 0.018, 0.036, 6);

    const manifoldPlate = createSteppedCollarGeometry(1.04, 0.28, 0.09);
    const manifoldHub = new THREE.CylinderGeometry(0.32, 0.34, 0.11, 32);
    const hexBolt = new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6);
    const feedthroughPort = new THREE.CylinderGeometry(0.026, 0.032, 0.095, 10);

    const outerColumn = new THREE.CylinderGeometry(0.028, 0.028, 0.64, 12);
    const columnCollar = new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12);

    const sCables: THREE.BufferGeometry[] = [];
    const clusterCount = 6;
    const strandsPerCluster = 5;
    for (let c = 0; c < clusterCount; c += 1) {
      const baseAngle = (c / clusterCount) * Math.PI * 2 + 0.18;
      for (let s = 0; s < strandsPerCluster; s += 1) {
        const offsetAngle = (s - (strandsPerCluster - 1) * 0.5) * 0.085;
        const aTop = baseAngle + offsetAngle;
        const aMid = baseAngle + offsetAngle * 1.45 + (s % 2 === 0 ? 0.06 : -0.05);
        const aBot = baseAngle + offsetAngle * 0.72;
        const bow = 1.2 + (s % 3) * 0.055;
        const rTop = 1.04 - (s % 2) * 0.05;
        const rBot = 0.76 + (s % 3) * 0.035;
        const points = [
          new THREE.Vector3(Math.cos(aTop) * rTop, 0.36, Math.sin(aTop) * rTop),
          new THREE.Vector3(Math.cos(aMid) * bow, 0.14 + (s % 2) * 0.04, Math.sin(aMid) * bow),
          new THREE.Vector3(Math.cos(aMid) * (bow - 0.16), -0.06, Math.sin(aMid) * (bow - 0.16)),
          new THREE.Vector3(Math.cos(aBot) * (rBot + 0.06), -0.22, Math.sin(aBot) * (rBot + 0.06)),
          new THREE.Vector3(Math.cos(aBot) * rBot, -0.34, Math.sin(aBot) * rBot)
        ];
        sCables.push(createCableTubeGeometry(points, 0.0145, 20, 6));
      }
    }

    const preampBlock = chamferBox(0.24, 0.4, 0.15, 0.012);
    const preampPin = new THREE.CylinderGeometry(0.012, 0.012, 0.065, 8);
    preampPin.rotateZ(Math.PI / 2);
    const verticalCoax = new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8);
    const cageCore = new THREE.CylinderGeometry(0.14, 0.14, 0.58, 20);

    return {
      crownOuter,
      crownCap,
      crownInnerRing,
      silverCollar,
      silverInnerLip,
      fastenerBolt,
      manifoldPlate,
      manifoldHub,
      hexBolt,
      feedthroughPort,
      outerColumn,
      columnCollar,
      sCables,
      preampBlock,
      preampPin,
      verticalCoax,
      cageCore
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const createdMeshes: THREE.InstancedMesh[] = [];

    if (layer2InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2;
        dummy.position.set(Math.cos(angle) * 1.11, -0.048, Math.sin(angle) * 1.11);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l2-bolts', geos.fastenerBolt, materials.goldPolished, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer2InstRef.current));
    }

    if (layer3InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2;
        dummy.position.set(Math.cos(angle) * 0.96, -0.036, Math.sin(angle) * 0.96);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l3-hex', geos.hexBolt, materials.goldPolished, dummy.matrix);
      }
      for (let c = 0; c < 6; c += 1) {
        const baseAngle = (c / 6) * Math.PI * 2 + 0.18;
        for (let k = -1; k <= 1; k += 1) {
          const angle = baseAngle + k * 0.11;
          dummy.position.set(Math.cos(angle) * 0.72, -0.055, Math.sin(angle) * 0.72);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          kit.add('l3-ports', geos.feedthroughPort, materials.goldDeep, dummy.matrix);
        }
      }
      createdMeshes.push(...kit.buildInto(layer3InstRef.current));
    }

    if (layer4InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const r = 0.78;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l4-cols', geos.outerColumn, materials.goldSatin, dummy.matrix);

        for (const cy of [-0.26, 0.26]) {
          dummy.position.set(Math.cos(angle) * r, cy, Math.sin(angle) * r);
          dummy.updateMatrix();
          kit.add('l4-collars', geos.columnCollar, materials.goldPolished, dummy.matrix);
        }
      }
      createdMeshes.push(...kit.buildInto(layer4InstRef.current));
    }

    if (layer5InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 4; i += 1) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const r = 0.42;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l5-preamps', geos.preampBlock, materials.silverBrushed, dummy.matrix);

        for (let p = 0; p < 3; p += 1) {
          const py = -0.11 + p * 0.11;
          dummy.position.set(
            Math.cos(angle) * (r + 0.12),
            py,
            Math.sin(angle) * (r + 0.12)
          );
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          kit.add('l5-pins', geos.preampPin, materials.goldPolished, dummy.matrix);
        }
      }

      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 0.62 : 0.26;
        dummy.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('l5-coax', geos.verticalCoax, materials.goldPolished, dummy.matrix);
      }
      createdMeshes.push(...kit.buildInto(layer5InstRef.current));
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
      geos.crownOuter.dispose();
      geos.crownCap.dispose();
      geos.crownInnerRing.dispose();
      geos.silverCollar.dispose();
      geos.silverInnerLip.dispose();
      geos.fastenerBolt.dispose();
      geos.manifoldPlate.dispose();
      geos.manifoldHub.dispose();
      geos.hexBolt.dispose();
      geos.feedthroughPort.dispose();
      geos.outerColumn.dispose();
      geos.columnCollar.dispose();
      geos.sCables.forEach((g) => g.dispose());
      geos.preampBlock.dispose();
      geos.preampPin.dispose();
      geos.verticalCoax.dispose();
      geos.cageCore.dispose();
    };
  }, [geos]);

  return (
    <>
      <group
        ref={(el) => {
          layerRefs.current[0] = el;
        }}
      >
        <mesh geometry={geos.crownOuter} material={materials.goldOuterShell} />
        <mesh geometry={geos.crownCap} material={materials.goldDeep} position={[0, 0.02, 0]} />
        <mesh geometry={geos.crownInnerRing} material={materials.goldPolished} position={[0, -0.09, 0]} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[1] = el;
        }}
      >
        <mesh geometry={geos.silverCollar} material={materials.silverOuterShell} />
        <mesh geometry={geos.silverInnerLip} material={materials.silverDark} />
        <group ref={layer2InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[2] = el;
        }}
      >
        <mesh geometry={geos.manifoldPlate} material={materials.goldOuterShell} />
        <mesh geometry={geos.manifoldHub} material={materials.goldDeep} />
        <group ref={layer3InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[3] = el;
        }}
      >
        {geos.sCables.map((cableGeo, idx) => (
          <mesh key={idx} geometry={cableGeo} material={materials.cableSlate} />
        ))}
        <group ref={layer4InstRef} />
      </group>

      <group
        ref={(el) => {
          layerRefs.current[4] = el;
        }}
      >
        <mesh geometry={geos.cageCore} material={materials.goldDeep} />
        <group ref={layer5InstRef} />
      </group>
    </>
  );
}
