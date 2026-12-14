import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { FactoryZonesProps } from '../../types/FactoryZonesProps';
import { createCableTubeGeometry } from '../core/chandelierGeometry';
import { chamferBox, GeometryKit } from '../core/geometryKit';

export function FactoryCoreJunctions({ materials, zoneRefs }: FactoryZonesProps) {
  const zone9InstRef = useRef<THREE.Group | null>(null);
  const zone11InstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const hexBackplate = new THREE.CylinderGeometry(0.145, 0.155, 0.028, 6);
    hexBackplate.rotateX(Math.PI * 0.44);
    const hexFaceplate = new THREE.CylinderGeometry(0.128, 0.128, 0.016, 6);
    hexFaceplate.rotateX(Math.PI * 0.44);
    const waveguideSlot = chamferBox(0.18, 0.012, 0.012, 0.002);
    const hexProbe = new THREE.CylinderGeometry(0.011, 0.014, 0.055, 8);
    hexProbe.rotateX(Math.PI * 0.44);
    const dipoleMast = new THREE.CylinderGeometry(0.008, 0.009, 0.34, 8);
    const dipoleCross = chamferBox(0.095, 0.01, 0.01, 0.002);
    const dipoleBeacon = new THREE.SphereGeometry(0.015, 8, 8);
    const collectorRail = chamferBox(0.68, 0.02, 0.028, 0.003);
    const framingRack = chamferBox(0.44, 0.42, 0.15, 0.009);
    const rackTrim = chamferBox(0.46, 0.02, 0.17, 0.004);
    const rackStrip = chamferBox(0.32, 0.018, 0.014, 0.003);
    const jt808Conduit = createCableTubeGeometry(
      [
        new THREE.Vector3(-0.08, 0.06, -0.1),
        new THREE.Vector3(-0.46, 0.04, -0.78),
        new THREE.Vector3(-0.96, -0.1, -1.52)
      ],
      0.02,
      16,
      6
    );

    const dagPylon = chamferBox(0.11, 0.48, 0.11, 0.008);
    const dagCap = new THREE.CylinderGeometry(0.068, 0.078, 0.06, 12);
    const checkpointPedestal = chamferBox(0.18, 0.16, 0.18, 0.01);
    const dagPin = new THREE.SphereGeometry(0.026, 8, 8);
    const dagRing = new THREE.TorusGeometry(0.92, 0.02, 8, 40);
    dagRing.rotateX(Math.PI / 2);

    const mainConduits = [
      createCableTubeGeometry(
        [
          new THREE.Vector3(1.68, 1.35, 0.8),
          new THREE.Vector3(2.35, 1.15, 0.85),
          new THREE.Vector3(2.9, 0.95, 0.9)
        ],
        0.032,
        14,
        6
      ),
      createCableTubeGeometry(
        [
          new THREE.Vector3(-1.68, 1.35, 0.85),
          new THREE.Vector3(-2.38, 1.05, 0.9),
          new THREE.Vector3(-2.95, 0.85, 0.95)
        ],
        0.032,
        14,
        6
      ),
      createCableTubeGeometry(
        [
          new THREE.Vector3(-1.45, 0.05, -1.65),
          new THREE.Vector3(-1.72, -0.05, -2.15),
          new THREE.Vector3(-1.95, -0.15, -2.5)
        ],
        0.03,
        14,
        6
      ),
      createCableTubeGeometry(
        [
          new THREE.Vector3(1.5, -1.25, -1.4),
          new THREE.Vector3(2.05, -1.08, -1.72),
          new THREE.Vector3(2.5, -0.82, -1.95)
        ],
        0.03,
        14,
        6
      ),
      createCableTubeGeometry(
        [
          new THREE.Vector3(-1.45, -1.25, 1.35),
          new THREE.Vector3(-1.85, -1.12, 1.65),
          new THREE.Vector3(-2.15, -0.9, 1.88)
        ],
        0.028,
        14,
        6
      )
    ];

    return {
      hexBackplate,
      hexFaceplate,
      waveguideSlot,
      hexProbe,
      dipoleMast,
      dipoleCross,
      dipoleBeacon,
      collectorRail,
      framingRack,
      rackTrim,
      rackStrip,
      jt808Conduit,
      dagPylon,
      dagCap,
      checkpointPedestal,
      dagPin,
      dagRing,
      mainConduits
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const created: THREE.InstancedMesh[] = [];

    if (zone9InstRef.current) {
      const kit = new GeometryKit();
      for (const [dx, yaw] of [
        [-0.25, -0.22],
        [0.25, 0.22]
      ] as Array<[number, number]>) {
        dummy.position.set(dx, 0.24, 0.08);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        kit.add('z9-hex-back', geos.hexBackplate, materials.graphitePanel, dummy.matrix);

        dummy.position.set(dx, 0.245, 0.098);
        dummy.updateMatrix();
        kit.add('z9-hex-face', geos.hexFaceplate, materials.silverDark, dummy.matrix);

        dummy.position.set(dx, 0.252, 0.122);
        dummy.updateMatrix();
        kit.add('z9-probe', geos.hexProbe, materials.goldPolished, dummy.matrix);

        for (const sy of [-0.045, 0, 0.045]) {
          dummy.position.set(dx, 0.245 + sy, 0.112);
          dummy.updateMatrix();
          kit.add('z9-slot', geos.waveguideSlot, materials.goldSatin, dummy.matrix);
        }
      }

      for (let d = 0; d < 5; d += 1) {
        const dx = -0.28 + d * 0.14;
        dummy.position.set(dx, 0.48, -0.02);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add(
          d % 2 === 0 ? 'z9-mast-gold' : 'z9-mast-silver',
          geos.dipoleMast,
          d % 2 === 0 ? materials.goldPolished : materials.silverBrushed,
          dummy.matrix
        );

        for (const cy of [0.43, 0.56]) {
          dummy.position.set(dx, cy, -0.02);
          dummy.updateMatrix();
          kit.add('z9-cross', geos.dipoleCross, materials.silverBrushed, dummy.matrix);
        }

        dummy.position.set(dx, 0.66, -0.02);
        dummy.updateMatrix();
        kit.add('z9-beacon', geos.dipoleBeacon, materials.violetPin, dummy.matrix);
      }

      for (const ty of [-0.21, 0.21]) {
        dummy.position.set(0, ty, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z9-trim', geos.rackTrim, materials.goldSatin, dummy.matrix);
      }

      for (let i = 0; i < 4; i += 1) {
        dummy.position.set(0, -0.11 + i * 0.075, 0.082);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z9-strip', geos.rackStrip, materials.violetPin, dummy.matrix);
      }
      created.push(...kit.buildInto(zone9InstRef.current));
    }

    if (zone11InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2 + 0.52;
        const r = 0.92;
        const px = Math.cos(angle) * r;
        const pz = Math.sin(angle) * r;
        dummy.position.set(px, -0.02, pz);
        dummy.rotation.set(0, -angle, 0);
        dummy.updateMatrix();
        kit.add('z11-pylon', geos.dagPylon, materials.graphitePanel, dummy.matrix);

        dummy.position.set(px, 0.24, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z11-cap', geos.dagCap, materials.goldPolished, dummy.matrix);

        dummy.position.set(px, 0.3, pz);
        dummy.updateMatrix();
        kit.add('z11-pin', geos.dagPin, materials.violetPin, dummy.matrix);

        dummy.position.set(px, -0.24, pz);
        dummy.updateMatrix();
        kit.add('z11-ped', geos.checkpointPedestal, materials.graphiteFrame, dummy.matrix);
      }
      created.push(...kit.buildInto(zone11InstRef.current));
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
      geos.hexBackplate.dispose();
      geos.hexFaceplate.dispose();
      geos.waveguideSlot.dispose();
      geos.hexProbe.dispose();
      geos.dipoleMast.dispose();
      geos.dipoleCross.dispose();
      geos.dipoleBeacon.dispose();
      geos.collectorRail.dispose();
      geos.framingRack.dispose();
      geos.rackTrim.dispose();
      geos.rackStrip.dispose();
      geos.jt808Conduit.dispose();
      geos.dagPylon.dispose();
      geos.dagCap.dispose();
      geos.checkpointPedestal.dispose();
      geos.dagPin.dispose();
      geos.dagRing.dispose();
      geos.mainConduits.forEach((g) => g.dispose());
    };
  }, [geos]);

  return (
    <>
      <group>
        {geos.mainConduits.map((conduitGeo, idx) => (
          <mesh key={idx} geometry={conduitGeo} material={materials.cableSlate} />
        ))}
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[8] = el;
        }}
        position={[1.05, -0.14, 1.98]}
        rotation={[0, 0.24, 0]}
      >
        <mesh geometry={geos.framingRack} material={materials.factoryOuterShell} />
        <mesh geometry={geos.collectorRail} material={materials.goldSatin} position={[0, 0.31, -0.02]} />
        <mesh geometry={geos.jt808Conduit} material={materials.goldPolished} />
        <group ref={zone9InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[10] = el;
        }}
        position={[0, -0.92, 0]}
      >
        <mesh geometry={geos.dagRing} material={materials.goldSatin} position={[0, -0.22, 0]} />
        <group ref={zone11InstRef} />
      </group>
    </>
  );
}
