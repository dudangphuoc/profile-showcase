import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { FactoryZonesProps } from '../../types/FactoryZonesProps';
import { createCableTubeGeometry } from '../core/chandelierGeometry';
import { chamferBox, GeometryKit } from '../core/geometryKit';

export function FactoryEastWing({ materials, zoneRefs }: FactoryZonesProps) {
  const zone3InstRef = useRef<THREE.Group | null>(null);
  const zone4InstRef = useRef<THREE.Group | null>(null);
  const zone5InstRef = useRef<THREE.Group | null>(null);
  const zone10InstRef = useRef<THREE.Group | null>(null);
  const zone13InstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const rackChassis = chamferBox(0.33, 0.96, 0.4, 0.01);
    const rackTopTrim = chamferBox(0.34, 0.018, 0.41, 0.004);
    const rackBlade = chamferBox(0.27, 0.056, 0.42, 0.004);
    const rackLed = chamferBox(0.026, 0.026, 0.018, 0.003);
    const skidBase = chamferBox(1.86, 0.055, 0.72, 0.008);
    const skidTrim = chamferBox(1.88, 0.016, 0.74, 0.004);
    const readBusbar = createCableTubeGeometry(
      [
        new THREE.Vector3(-0.7, 0.42, -0.08),
        new THREE.Vector3(-1.35, 0.62, -0.28),
        new THREE.Vector3(-2.15, 0.46, -0.58)
      ],
      0.028,
      18,
      7
    );
    const writeBusbar = createCableTubeGeometry(
      [
        new THREE.Vector3(-0.7, 0.28, 0.1),
        new THREE.Vector3(-1.42, 0.42, -0.14),
        new THREE.Vector3(-2.18, 0.34, -0.45)
      ],
      0.028,
      18,
      7
    );

    const rfRack = chamferBox(0.26, 0.74, 0.24, 0.01);
    const rfPin = new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8);
    rfPin.rotateZ(Math.PI / 2);
    const rfCables: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i += 1) {
      const zOff = -0.68 + i * 0.27;
      rfCables.push(
        createCableTubeGeometry(
          [
            new THREE.Vector3(-0.18, 0.24, zOff),
            new THREE.Vector3(-0.98, 0.44 + (i % 2) * 0.08, zOff * 0.65),
            new THREE.Vector3(-1.65, 0.32, zOff * 0.32),
            new THREE.Vector3(-2.22, 0.5, 0.45 + zOff * 0.15)
          ],
          0.016,
          18,
          6
        )
      );
    }

    const bridgeDeck = chamferBox(1.45, 0.09, 0.72, 0.01);
    const bridgeGlass = chamferBox(1.38, 0.38, 0.03, 0.004);
    const bffConsole = chamferBox(0.32, 0.24, 0.22, 0.008);
    const bffSplitter = new THREE.CylinderGeometry(0.06, 0.07, 0.22, 12);
    const bffStrut = chamferBox(0.08, 0.56, 0.08, 0.006);

    const foundrySkid = chamferBox(1.75, 0.09, 1.35, 0.012);
    const clickhouseTower = new THREE.CylinderGeometry(0.18, 0.21, 0.92, 12);
    const sqlBlock = chamferBox(0.36, 0.54, 0.38, 0.014);
    const tieRod = new THREE.CylinderGeometry(0.015, 0.015, 0.58, 8);
    const redisTorus = new THREE.TorusGeometry(0.22, 0.065, 12, 28);
    redisTorus.rotateX(Math.PI / 2);
    const nosqlDrum = new THREE.CylinderGeometry(0.2, 0.2, 0.56, 20);
    const foundryPipe = createCableTubeGeometry(
      [
        new THREE.Vector3(-0.6, 0.2, 0.35),
        new THREE.Vector3(-1.35, 0.42, 0.95),
        new THREE.Vector3(-2.0, 0.28, 1.48)
      ],
      0.026,
      18,
      7
    );

    const carouselBase = new THREE.CylinderGeometry(0.68, 0.72, 0.1, 36);
    const carouselRim = new THREE.TorusGeometry(0.69, 0.025, 8, 40);
    carouselRim.rotateX(Math.PI / 2);
    const posStation = chamferBox(0.14, 0.22, 0.12, 0.008);
    const flowMeterBody = new THREE.CylinderGeometry(0.085, 0.085, 0.48, 16);
    flowMeterBody.rotateZ(Math.PI / 2);
    const flowMeterRing = new THREE.TorusGeometry(0.095, 0.016, 8, 20);
    flowMeterRing.rotateY(Math.PI / 2);

    return {
      rackChassis,
      rackTopTrim,
      rackBlade,
      rackLed,
      skidBase,
      skidTrim,
      readBusbar,
      writeBusbar,
      rfRack,
      rfPin,
      rfCables,
      bridgeDeck,
      bridgeGlass,
      bffConsole,
      bffSplitter,
      bffStrut,
      foundrySkid,
      clickhouseTower,
      sqlBlock,
      tieRod,
      redisTorus,
      nosqlDrum,
      foundryPipe,
      carouselBase,
      carouselRim,
      posStation,
      flowMeterBody,
      flowMeterRing
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const created: THREE.InstancedMesh[] = [];

    if (zone3InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 4; i += 1) {
        const rx = -0.66 + i * 0.44;
        dummy.position.set(rx, 0.51, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('z3-rack', geos.rackChassis, materials.factoryOuterShell, dummy.matrix);

        dummy.position.set(rx, 1.0, 0);
        dummy.updateMatrix();
        kit.add('z3-trim', geos.rackTopTrim, materials.goldSatin, dummy.matrix);

        for (let b = 0; b < 6; b += 1) {
          const by = 0.16 + b * 0.138;
          dummy.position.set(rx, by, 0.014);
          dummy.updateMatrix();
          kit.add('z3-blade', geos.rackBlade, materials.silverBrushed, dummy.matrix);

          dummy.position.set(rx + 0.105, by, 0.224);
          dummy.updateMatrix();
          kit.add('z3-led', geos.rackLed, materials.violetPin, dummy.matrix);
        }
      }
      created.push(...kit.buildInto(zone3InstRef.current));
    }

    if (zone4InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 6; i += 1) {
        const angle = -0.58 + i * 0.23;
        const r = 0.72;
        const px = Math.cos(angle) * r - 0.58;
        const pz = Math.sin(angle) * r;
        dummy.position.set(px, 0.36, pz);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('z4-rack', geos.rfRack, materials.silverBrushed, dummy.matrix);

        for (let p = 0; p < 4; p += 1) {
          const py = 0.12 + p * 0.15;
          dummy.position.set(px - Math.cos(angle) * 0.15, py, pz - Math.sin(angle) * 0.15);
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          kit.add('z4-pin', geos.rfPin, materials.goldPolished, dummy.matrix);
        }
      }
      created.push(...kit.buildInto(zone4InstRef.current));
    }

    if (zone5InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 3; i += 1) {
        const x = -0.44 + i * 0.44;
        dummy.position.set(x, 0.16, 0.04);
        dummy.rotation.set(-0.28, 0, 0);
        dummy.updateMatrix();
        kit.add('z5-console', geos.bffConsole, materials.silverBrushed, dummy.matrix);
      }
      for (const sx of [-0.52, 0.52]) {
        dummy.position.set(sx, 0.16, -0.22);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z5-splitter', geos.bffSplitter, materials.goldPolished, dummy.matrix);

        dummy.position.set(sx, -0.28, -0.2);
        dummy.rotation.set(0.32, 0, 0);
        dummy.updateMatrix();
        kit.add('z5-strut', geos.bffStrut, materials.graphiteFrame, dummy.matrix);
      }
      created.push(...kit.buildInto(zone5InstRef.current));
    }

    if (zone10InstRef.current) {
      const kit = new GeometryKit();
      for (const sx of [-0.26, 0.2]) {
        dummy.position.set(sx, 0.32, -0.24);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z10-sql', geos.sqlBlock, materials.graphitePanel, dummy.matrix);

        for (const tx of [-0.14, 0.14]) {
          dummy.position.set(sx + tx, 0.34, -0.04);
          dummy.updateMatrix();
          kit.add('z10-rod', geos.tieRod, materials.goldPolished, dummy.matrix);
        }
      }
      created.push(...kit.buildInto(zone10InstRef.current));
    }

    if (zone13InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2;
        const r = 0.52;
        dummy.position.set(Math.cos(angle) * r, 0.16, Math.sin(angle) * r);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('z13-station', geos.posStation, materials.silverBrushed, dummy.matrix);
      }
      for (const mz of [-0.18, 0.18]) {
        dummy.position.set(-0.78, 0.18, mz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z13-meter', geos.flowMeterBody, materials.silverDark, dummy.matrix);

        for (const rx of [-0.94, -0.62]) {
          dummy.position.set(rx, 0.18, mz);
          dummy.updateMatrix();
          kit.add('z13-ring', geos.flowMeterRing, materials.goldPolished, dummy.matrix);
        }
      }
      created.push(...kit.buildInto(zone13InstRef.current));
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
      geos.rackChassis.dispose();
      geos.rackTopTrim.dispose();
      geos.rackBlade.dispose();
      geos.rackLed.dispose();
      geos.skidBase.dispose();
      geos.skidTrim.dispose();
      geos.readBusbar.dispose();
      geos.writeBusbar.dispose();
      geos.rfRack.dispose();
      geos.rfPin.dispose();
      geos.rfCables.forEach((g) => g.dispose());
      geos.bridgeDeck.dispose();
      geos.bridgeGlass.dispose();
      geos.bffConsole.dispose();
      geos.bffSplitter.dispose();
      geos.bffStrut.dispose();
      geos.foundrySkid.dispose();
      geos.clickhouseTower.dispose();
      geos.sqlBlock.dispose();
      geos.tieRod.dispose();
      geos.redisTorus.dispose();
      geos.nosqlDrum.dispose();
      geos.foundryPipe.dispose();
      geos.carouselBase.dispose();
      geos.carouselRim.dispose();
      geos.posStation.dispose();
      geos.flowMeterBody.dispose();
      geos.flowMeterRing.dispose();
    };
  }, [geos]);

  return (
    <>
      <group
        ref={(el) => {
          zoneRefs.current[2] = el;
        }}
        position={[3.0, 0.65, 0.9]}
      >
        <mesh geometry={geos.skidBase} material={materials.graphiteFrame} />
        <mesh geometry={geos.skidTrim} material={materials.goldSatin} position={[0, 0.026, 0]} />
        <mesh geometry={geos.readBusbar} material={materials.goldPolished} />
        <mesh geometry={geos.writeBusbar} material={materials.goldSatin} />
        <group ref={zone3InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[3] = el;
        }}
        position={[3.1, 0.25, -1.05]}
      >
        {geos.rfCables.map((cableGeo, idx) => (
          <mesh key={idx} geometry={cableGeo} material={materials.cableSlate} />
        ))}
        <group ref={zone4InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[4] = el;
        }}
        position={[2.15, 0.45, 2.35]}
        rotation={[0, -0.52, 0]}
      >
        <mesh geometry={geos.bridgeDeck} material={materials.graphitePanel} />
        <mesh geometry={geos.bridgeGlass} material={materials.glassSlate} position={[0, 0.22, 0.34]} />
        <group ref={zone5InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[9] = el;
        }}
        position={[2.65, -0.85, -2.05]}
      >
        <mesh geometry={geos.foundrySkid} material={materials.graphiteFrame} />
        <mesh geometry={geos.clickhouseTower} material={materials.goldSatin} position={[-0.56, 0.5, 0.32]} />
        <mesh geometry={geos.redisTorus} material={materials.goldPolished} position={[0.48, 0.26, 0.3]} />
        <mesh geometry={geos.nosqlDrum} material={materials.silverBrushed} position={[0.56, 0.33, -0.26]} />
        <mesh geometry={geos.foundryPipe} material={materials.cableSlate} />
        <group ref={zone10InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[12] = el;
        }}
        position={[2.05, -1.28, 1.15]}
      >
        <mesh geometry={geos.carouselBase} material={materials.graphiteFrame} />
        <mesh geometry={geos.carouselRim} material={materials.goldPolished} position={[0, 0.06, 0]} />
        <group ref={zone13InstRef} />
      </group>
    </>
  );
}
