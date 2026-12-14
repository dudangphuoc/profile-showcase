import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { FactoryZonesProps } from '../../types/FactoryZonesProps';
import { createCableTubeGeometry, createHelicalCoilGeometry } from '../core/chandelierGeometry';
import { chamferBox, GeometryKit } from '../core/geometryKit';

export function FactoryWestWing({ materials, zoneRefs }: FactoryZonesProps) {
  const zone6InstRef = useRef<THREE.Group | null>(null);
  const zone7InstRef = useRef<THREE.Group | null>(null);
  const zone8InstRef = useRef<THREE.Group | null>(null);
  const zone12InstRef = useRef<THREE.Group | null>(null);
  const zone14InstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const rackPost = chamferBox(0.056, 1.22, 0.056, 0.006);
    const rackShelf = chamferBox(1.54, 0.032, 0.48, 0.005);
    const rackShelfTrim = chamferBox(1.55, 0.014, 0.02, 0.003);
    const chamberBody = new THREE.CylinderGeometry(0.106, 0.106, 0.27, 16);
    const chamberCap = new THREE.CylinderGeometry(0.116, 0.116, 0.038, 16);
    const valveLock = new THREE.TorusGeometry(0.048, 0.0095, 6, 12);
    const statusDot = new THREE.SphereGeometry(0.016, 8, 8);
    const vaultFeed = createCableTubeGeometry(
      [
        new THREE.Vector3(0.75, 0.42, -0.1),
        new THREE.Vector3(1.55, 0.52, -0.42),
        new THREE.Vector3(2.25, 0.32, -0.78)
      ],
      0.025,
      18,
      7
    );

    const brokerDrum = new THREE.CylinderGeometry(0.18, 0.18, 0.86, 20);
    brokerDrum.rotateZ(Math.PI / 2);
    const drumCradle = chamferBox(0.1, 0.24, 0.34, 0.008);
    const handWheel = new THREE.TorusGeometry(0.08, 0.015, 8, 16);
    const outboxPipe = createCableTubeGeometry(
      [
        new THREE.Vector3(0.45, 0.26, 0),
        new THREE.Vector3(1.32, 0.36, 0.46),
        new THREE.Vector3(2.25, 0.22, 0.86)
      ],
      0.032,
      18,
      7
    );

    const railBeam = chamferBox(1.85, 0.08, 0.32, 0.008);
    const checkpointArch = chamferBox(0.07, 0.52, 0.42, 0.006);
    const checkpointBar = chamferBox(0.09, 0.06, 0.44, 0.005);
    const siloCylinder = new THREE.CylinderGeometry(0.28, 0.28, 1.18, 24);
    const siloCap = new THREE.CylinderGeometry(0.16, 0.29, 0.14, 24);
    const spiralRail = createHelicalCoilGeometry(0.34, 1.05, 2.2, 0.014, 64, 6);

    const graphNode = new THREE.SphereGeometry(0.048, 12, 12);
    const vectorSlab = chamferBox(0.56, 0.54, 0.022, 0.003);
    const slabFrame = chamferBox(0.6, 0.028, 0.036, 0.003);
    const aclPillar = chamferBox(0.064, 0.76, 0.064, 0.006);
    const aclHeader = chamferBox(0.9, 0.056, 0.082, 0.006);
    const aclTrim = chamferBox(0.92, 0.016, 0.088, 0.003);
    const aclBar = chamferBox(0.84, 0.02, 0.02, 0.003);

    const nodePositions: Array<[number, number, number]> = [
      [-0.45, 0.52, 0.28],
      [-0.12, 0.68, 0.14],
      [0.24, 0.54, 0.3],
      [0.48, 0.36, 0.08],
      [-0.36, 0.26, -0.18],
      [0.04, 0.38, -0.22],
      [0.34, 0.22, -0.24],
      [-0.18, 0.14, 0.24],
      [0.16, 0.12, 0.12],
      [-0.5, 0.36, 0.02]
    ];
    const edgePairs: Array<[number, number]> = [
      [0, 1],
      [1, 2],
      [2, 3],
      [0, 9],
      [9, 4],
      [4, 5],
      [5, 6],
      [1, 5],
      [2, 6],
      [7, 8],
      [0, 7],
      [8, 3]
    ];
    const graphEdges = edgePairs.map(([a, b]) => {
      const pa = nodePositions[a]!;
      const pb = nodePositions[b]!;
      return createCableTubeGeometry(
        [new THREE.Vector3(pa[0], pa[1], pa[2]), new THREE.Vector3(pb[0], pb[1], pb[2])],
        0.009,
        6,
        5
      );
    });

    const conveyorDeck = chamferBox(1.55, 0.09, 0.48, 0.008);
    const ocrArchSide = chamferBox(0.12, 0.66, 0.34, 0.008);
    const ocrArchTop = chamferBox(0.88, 0.14, 0.38, 0.01);
    const ocrSensor = new THREE.CylinderGeometry(0.065, 0.055, 0.12, 12);
    const ocrScanBar = chamferBox(0.56, 0.02, 0.04, 0.003);
    const rbacPillar = chamferBox(0.11, 0.54, 0.11, 0.008);

    return {
      rackPost,
      rackShelf,
      rackShelfTrim,
      chamberBody,
      chamberCap,
      valveLock,
      statusDot,
      vaultFeed,
      brokerDrum,
      drumCradle,
      handWheel,
      outboxPipe,
      railBeam,
      checkpointArch,
      checkpointBar,
      siloCylinder,
      siloCap,
      spiralRail,
      graphNode,
      vectorSlab,
      slabFrame,
      aclPillar,
      aclHeader,
      aclTrim,
      aclBar,
      nodePositions,
      graphEdges,
      conveyorDeck,
      ocrArchSide,
      ocrArchTop,
      ocrSensor,
      ocrScanBar,
      rbacPillar
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const created: THREE.InstancedMesh[] = [];

    if (zone6InstRef.current) {
      const kit = new GeometryKit();
      for (const px of [-0.74, 0.74]) {
        for (const pz of [-0.22, 0.22]) {
          dummy.position.set(px, 0.6, pz);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('z6-post', geos.rackPost, materials.factoryOuterShell, dummy.matrix);
        }
      }
      for (let row = 0; row < 3; row += 1) {
        const sy = 0.08 + row * 0.4;
        dummy.position.set(0, sy, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z6-shelf', geos.rackShelf, materials.graphitePanel, dummy.matrix);

        dummy.position.set(0, sy, 0.242);
        dummy.updateMatrix();
        kit.add('z6-trim', geos.rackShelfTrim, materials.goldSatin, dummy.matrix);

        for (let col = 0; col < 4; col += 1) {
          const cx = -0.52 + col * 0.35;
          dummy.position.set(cx, sy + 0.165, 0);
          dummy.updateMatrix();
          kit.add('z6-body', geos.chamberBody, materials.silverBrushed, dummy.matrix);

          dummy.position.set(cx, sy + 0.312, 0);
          dummy.updateMatrix();
          kit.add('z6-cap', geos.chamberCap, materials.goldPolished, dummy.matrix);

          dummy.position.set(cx, sy + 0.165, 0.128);
          dummy.updateMatrix();
          kit.add('z6-valve', geos.valveLock, materials.goldSatin, dummy.matrix);

          dummy.position.set(cx + 0.085, sy + 0.255, 0.11);
          dummy.updateMatrix();
          kit.add('z6-dot', geos.statusDot, materials.violetPin, dummy.matrix);
        }
      }
      created.push(...kit.buildInto(zone6InstRef.current));
    }

    if (zone7InstRef.current) {
      const kit = new GeometryKit();
      const drumYs = [0.02, 0.42, 0.22];
      const drumZs = [-0.28, -0.28, 0.28];
      for (let i = 0; i < 3; i += 1) {
        const dy = drumYs[i]!;
        const dz = drumZs[i]!;
        dummy.position.set(0, dy, dz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z7-drum', geos.brokerDrum, materials.silverBrushed, dummy.matrix);

        for (const cx of [-0.28, 0.28]) {
          dummy.position.set(cx, dy - 0.14, dz);
          dummy.updateMatrix();
          kit.add('z7-cradle', geos.drumCradle, materials.goldDeep, dummy.matrix);
        }

        dummy.position.set(0.46, dy, dz);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.updateMatrix();
        kit.add('z7-wheel', geos.handWheel, materials.goldPolished, dummy.matrix);
      }
      created.push(...kit.buildInto(zone7InstRef.current));
    }

    if (zone8InstRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 5; i += 1) {
        const gx = -0.78 + i * 0.38;
        dummy.position.set(gx, 0.28, 0.32);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z8-arch', geos.checkpointArch, materials.graphitePanel, dummy.matrix);

        dummy.position.set(gx, 0.54, 0.32);
        dummy.updateMatrix();
        kit.add('z8-bar', geos.checkpointBar, materials.goldPolished, dummy.matrix);
      }
      for (const sx of [-0.46, 0.46]) {
        dummy.position.set(sx, 0.62, -0.45);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z8-silo', geos.siloCylinder, materials.silverBrushed, dummy.matrix);

        dummy.position.set(sx, 1.28, -0.45);
        dummy.updateMatrix();
        kit.add('z8-cap', geos.siloCap, materials.goldPolished, dummy.matrix);

        dummy.position.set(sx, 0.6, -0.45);
        dummy.updateMatrix();
        kit.add('z8-stairs', geos.spiralRail, materials.goldSatin, dummy.matrix);
      }
      created.push(...kit.buildInto(zone8InstRef.current));
    }

    if (zone12InstRef.current) {
      const kit = new GeometryKit();
      for (const [nx, ny, nz] of geos.nodePositions) {
        dummy.position.set(nx, ny, nz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z12-node', geos.graphNode, materials.goldPolished, dummy.matrix);
      }
      for (let s = 0; s < 5; s += 1) {
        const sz = -0.34 + s * 0.17;
        dummy.position.set(0, 0.36, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z12-slab', geos.vectorSlab, materials.glassSlate, dummy.matrix);

        dummy.position.set(0, 0.64, sz);
        dummy.updateMatrix();
        kit.add('z12-frame', geos.slabFrame, materials.silverBrushed, dummy.matrix);

        dummy.position.set(0, 0.085, sz);
        dummy.updateMatrix();
        kit.add('z12-base', geos.slabFrame, materials.goldSatin, dummy.matrix);
      }
      created.push(...kit.buildInto(zone12InstRef.current));
    }

    if (zone14InstRef.current) {
      const kit = new GeometryKit();
      for (const sx of [-0.18, 0.18]) {
        dummy.position.set(sx, 0.56, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z14-sensor', geos.ocrSensor, materials.silverBrushed, dummy.matrix);
      }
      const pillarCoords: Array<[number, number]> = [
        [-0.64, -0.32],
        [-0.64, 0.32],
        [0.64, -0.32],
        [0.64, 0.32]
      ];
      for (const [px, pz] of pillarCoords) {
        dummy.position.set(px, 0.3, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('z14-rbac', geos.rbacPillar, materials.graphitePanel, dummy.matrix);
      }
      created.push(...kit.buildInto(zone14InstRef.current));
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
      geos.rackPost.dispose();
      geos.rackShelf.dispose();
      geos.rackShelfTrim.dispose();
      geos.chamberBody.dispose();
      geos.chamberCap.dispose();
      geos.valveLock.dispose();
      geos.statusDot.dispose();
      geos.vaultFeed.dispose();
      geos.brokerDrum.dispose();
      geos.drumCradle.dispose();
      geos.handWheel.dispose();
      geos.outboxPipe.dispose();
      geos.railBeam.dispose();
      geos.checkpointArch.dispose();
      geos.checkpointBar.dispose();
      geos.siloCylinder.dispose();
      geos.siloCap.dispose();
      geos.spiralRail.dispose();
      geos.graphNode.dispose();
      geos.vectorSlab.dispose();
      geos.slabFrame.dispose();
      geos.aclPillar.dispose();
      geos.aclHeader.dispose();
      geos.aclTrim.dispose();
      geos.aclBar.dispose();
      geos.graphEdges.forEach((g) => g.dispose());
      geos.conveyorDeck.dispose();
      geos.ocrArchSide.dispose();
      geos.ocrArchTop.dispose();
      geos.ocrSensor.dispose();
      geos.ocrScanBar.dispose();
      geos.rbacPillar.dispose();
    };
  }, [geos]);

  return (
    <>
      <group
        ref={(el) => {
          zoneRefs.current[5] = el;
        }}
        position={[-3.05, 0.35, 0.95]}
      >
        <mesh geometry={geos.vaultFeed} material={materials.goldSatin} />
        <group ref={zone6InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[6] = el;
        }}
        position={[-3.1, -0.15, -1.05]}
      >
        <mesh geometry={geos.outboxPipe} material={materials.goldPolished} />
        <group ref={zone7InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[7] = el;
        }}
        position={[-1.95, -0.35, -2.65]}
      >
        <mesh geometry={geos.railBeam} material={materials.graphiteFrame} position={[0, 0.04, 0.32]} />
        <group ref={zone8InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[11] = el;
        }}
        position={[-2.25, -0.92, 1.95]}
      >
        <mesh geometry={geos.aclPillar} material={materials.graphiteFrame} position={[-0.42, 0.38, 0.44]} />
        <mesh geometry={geos.aclPillar} material={materials.graphiteFrame} position={[0.42, 0.38, 0.44]} />
        <mesh geometry={geos.aclHeader} material={materials.graphitePanel} position={[0, 0.77, 0.44]} />
        <mesh geometry={geos.aclTrim} material={materials.goldPolished} position={[0, 0.805, 0.44]} />
        <mesh geometry={geos.aclBar} material={materials.violetPin} position={[0, 0.72, 0.44]} />
        {geos.graphEdges.map((edgeGeo, idx) => (
          <mesh key={idx} geometry={edgeGeo} material={materials.goldSatin} />
        ))}
        <group ref={zone12InstRef} />
      </group>

      <group
        ref={(el) => {
          zoneRefs.current[13] = el;
        }}
        position={[-1.95, -1.28, 0.95]}
      >
        <mesh geometry={geos.conveyorDeck} material={materials.graphiteFrame} />
        <mesh geometry={geos.ocrArchSide} material={materials.graphitePanel} position={[-0.38, 0.36, 0]} />
        <mesh geometry={geos.ocrArchSide} material={materials.graphitePanel} position={[0.38, 0.36, 0]} />
        <mesh geometry={geos.ocrArchTop} material={materials.goldPolished} position={[0, 0.69, 0]} />
        <mesh geometry={geos.ocrScanBar} material={materials.violetPin} position={[0, 0.48, 0]} />
        <group ref={zone14InstRef} />
      </group>
    </>
  );
}
