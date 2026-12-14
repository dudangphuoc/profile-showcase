import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { FactoryZonesProps } from '../../types/FactoryZonesProps';
import { createCableTubeGeometry } from '../core/chandelierGeometry';
import { chamferBox, GeometryKit } from '../core/geometryKit';

export function FactoryGantryFrame({ materials, zoneRefs }: FactoryZonesProps) {
  const gantryInstRef = useRef<THREE.Group | null>(null);
  const zone2InstRef = useRef<THREE.Group | null>(null);
  const zone15InstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const columnWeb = chamferBox(0.14, 4.1, 0.14, 0.01);
    const columnFlange = chamferBox(0.24, 4.1, 0.04, 0.005);
    const columnFoot = chamferBox(0.42, 0.12, 0.42, 0.012);
    const topGirderX = chamferBox(3.75, 0.22, 0.18, 0.012);
    const topGirderZ = chamferBox(0.18, 0.22, 3.75, 0.012);
    const trolleyBeam = chamferBox(3.45, 0.12, 0.12, 0.008);
    const craneTrolley = chamferBox(0.48, 0.24, 0.44, 0.014);
    const braceStrut = new THREE.CylinderGeometry(0.022, 0.022, 1.48, 8);
    const stanchion = new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6);

    const catwalkRingUpper = new THREE.TorusGeometry(1.78, 0.065, 8, 56);
    catwalkRingUpper.rotateX(Math.PI / 2);
    const catwalkRingMid = new THREE.TorusGeometry(1.86, 0.068, 8, 56);
    catwalkRingMid.rotateX(Math.PI / 2);
    const catwalkRingLower = new THREE.TorusGeometry(1.64, 0.062, 8, 52);
    catwalkRingLower.rotateX(Math.PI / 2);

    const railUpper = new THREE.TorusGeometry(1.84, 0.014, 6, 56);
    railUpper.rotateX(Math.PI / 2);
    const railMid = new THREE.TorusGeometry(1.92, 0.014, 6, 56);
    railMid.rotateX(Math.PI / 2);
    const railLower = new THREE.TorusGeometry(1.7, 0.014, 6, 52);
    railLower.rotateX(Math.PI / 2);

    const radialBridge = chamferBox(1.15, 0.065, 0.34, 0.008);

    const galleryDeck = chamferBox(1.85, 0.08, 0.68, 0.01);
    const galleryRail = chamferBox(1.82, 0.028, 0.028, 0.004);
    const consoleBase = chamferBox(0.38, 0.28, 0.24, 0.01);
    const consoleScreen = chamferBox(0.34, 0.2, 0.03, 0.005);
    const consoleStrip = chamferBox(0.28, 0.022, 0.016, 0.003);

    const relayTower = chamferBox(0.14, 0.62, 0.14, 0.01);
    const relayCollar = new THREE.CylinderGeometry(0.09, 0.11, 0.08, 12);
    const beaconPin = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8);
    const beaconTip = new THREE.SphereGeometry(0.034, 10, 10);
    const meshRing = new THREE.TorusGeometry(1.18, 0.024, 8, 48);
    meshRing.rotateX(Math.PI / 2);

    const meshArcs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i += 1) {
      const a0 = (i / 6) * Math.PI * 2 + 0.26;
      const a1 = ((i + 1) / 6) * Math.PI * 2 + 0.26;
      const aMid = (a0 + a1) * 0.5;
      const r = 1.18;
      meshArcs.push(
        createCableTubeGeometry(
          [
            new THREE.Vector3(Math.cos(a0) * r, 0.24, Math.sin(a0) * r),
            new THREE.Vector3(Math.cos(aMid) * (r * 0.88), 0.1, Math.sin(aMid) * (r * 0.88)),
            new THREE.Vector3(Math.cos(a1) * r, 0.24, Math.sin(a1) * r)
          ],
          0.012,
          14,
          6
        )
      );
    }

    return {
      columnWeb,
      columnFlange,
      columnFoot,
      topGirderX,
      topGirderZ,
      trolleyBeam,
      craneTrolley,
      braceStrut,
      stanchion,
      catwalkRingUpper,
      catwalkRingMid,
      catwalkRingLower,
      railUpper,
      railMid,
      railLower,
      radialBridge,
      galleryDeck,
      galleryRail,
      consoleBase,
      consoleScreen,
      consoleStrip,
      relayTower,
      relayCollar,
      beaconPin,
      beaconTip,
      meshRing,
      meshArcs
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const created: THREE.InstancedMesh[] = [];

    if (gantryInstRef.current) {
      const kit = new GeometryKit();
      const corners: Array<[number, number]> = [
        [-1.75, -1.75],
        [1.75, -1.75],
        [1.75, 1.75],
        [-1.75, 1.75]
      ];
      for (const [cx, cz] of corners) {
        dummy.position.set(cx, 0.1, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('g-col-web', geos.columnWeb, materials.factoryOuterShell, dummy.matrix);

        for (const fz of [-0.08, 0.08]) {
          dummy.position.set(cx, 0.1, cz + fz);
          dummy.updateMatrix();
          kit.add('g-col-flange', geos.columnFlange, materials.graphitePanel, dummy.matrix);
        }

        for (const fy of [-1.92, 2.08]) {
          dummy.position.set(cx, fy, cz);
          dummy.updateMatrix();
          kit.add('g-col-foot', geos.columnFoot, materials.goldDeep, dummy.matrix);
        }
      }

      for (const gz of [-1.75, 1.75]) {
        dummy.position.set(0, 2.08, gz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('g-girder-x', geos.topGirderX, materials.factoryOuterShell, dummy.matrix);
      }

      for (const gx of [-1.75, 1.75]) {
        dummy.position.set(gx, 2.08, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('g-girder-z', geos.topGirderZ, materials.factoryOuterShell, dummy.matrix);
      }

      const ringSpecs: Array<{ y: number; r: number; posts: number }> = [
        { y: 1.35, r: 1.84, posts: 16 },
        { y: 0.05, r: 1.92, posts: 16 },
        { y: -1.25, r: 1.7, posts: 14 }
      ];
      for (const ring of ringSpecs) {
        for (let i = 0; i < ring.posts; i += 1) {
          const angle = (i / ring.posts) * Math.PI * 2;
          dummy.position.set(Math.cos(angle) * ring.r, ring.y + 0.14, Math.sin(angle) * ring.r);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('g-stanchion', geos.stanchion, materials.silverDark, dummy.matrix);
        }
      }

      const bridgePlacements: Array<[number, number, number, number]> = [
        [2.32, 0.05, 0.35, 0],
        [-2.32, 0.05, 0.35, 0],
        [2.15, -1.25, -0.8, -0.45],
        [-2.15, -1.25, -0.8, 0.45]
      ];
      for (const [bx, by, bz, ry] of bridgePlacements) {
        dummy.position.set(bx, by, bz);
        dummy.rotation.set(0, ry, 0);
        dummy.updateMatrix();
        kit.add('g-bridge', geos.radialBridge, materials.graphitePanel, dummy.matrix);
      }

      const braceYs = [-1.15, 0.25, 1.45];
      for (const by of braceYs) {
        for (const side of [-1.75, 1.75]) {
          dummy.position.set(side, by, -1.15);
          dummy.rotation.set(0.75, 0, 0);
          dummy.updateMatrix();
          kit.add('g-brace', geos.braceStrut, materials.goldDeep, dummy.matrix);

          dummy.position.set(side, by, 1.15);
          dummy.rotation.set(-0.75, 0, 0);
          dummy.updateMatrix();
          kit.add('g-brace', geos.braceStrut, materials.goldDeep, dummy.matrix);
        }
      }

      created.push(...kit.buildInto(gantryInstRef.current));
    }

    if (zone2InstRef.current) {
      const kit = new GeometryKit();
      const xs = [-0.56, 0, 0.56];
      for (const x of xs) {
        dummy.position.set(x, 0.18, -0.05);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z2-base', geos.consoleBase, materials.graphitePanel, dummy.matrix);

        dummy.position.set(x, 0.35, -0.1);
        dummy.rotation.set(-0.42, 0, 0);
        dummy.updateMatrix();
        kit.add('z2-screen', geos.consoleScreen, materials.silverBrushed, dummy.matrix);

        dummy.position.set(x, 0.41, -0.07);
        dummy.rotation.set(-0.42, 0, 0);
        dummy.updateMatrix();
        kit.add('z2-strip', geos.consoleStrip, materials.violetPin, dummy.matrix);
      }
      created.push(...kit.buildInto(zone2InstRef.current));
    }

    if (zone15InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2 + 0.26;
        const r = 1.18;
        const px = Math.cos(angle) * r;
        const pz = Math.sin(angle) * r;
        dummy.position.set(px, -0.05, pz);
        dummy.rotation.set(0, -angle, 0);
        dummy.updateMatrix();
        kit.add('z15-tower', geos.relayTower, materials.graphitePanel, dummy.matrix);

        dummy.position.set(px, 0.24, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z15-collar', geos.relayCollar, materials.goldPolished, dummy.matrix);

        dummy.position.set(px, 0.34, pz);
        dummy.updateMatrix();
        kit.add('z15-pin', geos.beaconPin, materials.silverBrushed, dummy.matrix);

        dummy.position.set(px, 0.43, pz);
        dummy.updateMatrix();
        kit.add('z15-tip', geos.beaconTip, materials.violetPin, dummy.matrix);
      }
      created.push(...kit.buildInto(zone15InstRef.current));
    }

    return () => {
      created.forEach((mesh) => {
        mesh.parent?.remove(mesh);
        mesh.dispose();
      });
    };
  }, [geos, materials]);

  useEffect(() => {
    return () => {
      geos.columnWeb.dispose();
      geos.columnFlange.dispose();
      geos.columnFoot.dispose();
      geos.topGirderX.dispose();
      geos.topGirderZ.dispose();
      geos.trolleyBeam.dispose();
      geos.craneTrolley.dispose();
      geos.braceStrut.dispose();
      geos.stanchion.dispose();
      geos.catwalkRingUpper.dispose();
      geos.catwalkRingMid.dispose();
      geos.catwalkRingLower.dispose();
      geos.railUpper.dispose();
      geos.railMid.dispose();
      geos.railLower.dispose();
      geos.radialBridge.dispose();
      geos.galleryDeck.dispose();
      geos.galleryRail.dispose();
      geos.consoleBase.dispose();
      geos.consoleScreen.dispose();
      geos.consoleStrip.dispose();
      geos.relayTower.dispose();
      geos.relayCollar.dispose();
      geos.beaconPin.dispose();
      geos.beaconTip.dispose();
      geos.meshRing.dispose();
      geos.meshArcs.forEach((g) => g.dispose());
    };
  }, [geos]);

  return (
    <>
      <group>
        <group ref={gantryInstRef} />
        <mesh geometry={geos.trolleyBeam} material={materials.goldSatin} position={[0, 2.08, 0.32]} />
        <mesh geometry={geos.trolleyBeam} material={materials.goldSatin} position={[0, 2.08, -0.32]} />
        <mesh geometry={geos.craneTrolley} material={materials.silverBrushed} position={[0, 2.06, 0]} />

        <mesh geometry={geos.catwalkRingUpper} material={materials.graphitePanel} position={[0, 1.35, 0]} />
        <mesh geometry={geos.railUpper} material={materials.goldSatin} position={[0, 1.62, 0]} />

        <mesh geometry={geos.catwalkRingMid} material={materials.graphitePanel} position={[0, 0.05, 0]} />
        <mesh geometry={geos.railMid} material={materials.goldSatin} position={[0, 0.32, 0]} />

        <mesh geometry={geos.catwalkRingLower} material={materials.graphitePanel} position={[0, -1.25, 0]} />
        <mesh geometry={geos.railLower} material={materials.goldSatin} position={[0, -0.98, 0]} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[1] = el;
        }}
        position={[0, 1.55, 1.9]}
      >
        <mesh geometry={geos.galleryDeck} material={materials.graphiteFrame} />
        <mesh geometry={geos.galleryRail} material={materials.goldPolished} position={[0, 0.24, 0.32]} />
        <mesh geometry={geos.galleryRail} material={materials.goldSatin} position={[0, 0.24, -0.32]} />
        <group ref={zone2InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[14] = el;
        }}
        position={[0, -1.48, 0]}
      >
        <mesh geometry={geos.meshRing} material={materials.graphiteFrame} position={[0, -0.24, 0]} />
        {geos.meshArcs.map((arcGeo, idx) => (
          <mesh key={idx} geometry={arcGeo} material={materials.cableSlate} />
        ))}
        <group ref={zone15InstRef} />
      </group>
    </>
  );
}
