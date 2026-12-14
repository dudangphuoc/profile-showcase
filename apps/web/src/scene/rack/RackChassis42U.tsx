import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { RackChassisProps } from '../../types/RackChassisProps';
import { chamferBox, GeometryKit } from '../core/geometryKit';
import {
  createFiberTubeGeometry,
  RACK_DEPTH,
  RACK_WIDTH,
  SLED_HOME_Y
} from '../core/rackGeometry';

export function RackChassis42U({
  materials,
  leftFrameRef,
  rightFrameRef,
  backplaneRef,
  crownRef,
  plinthRef,
  dockLedRefs
}: RackChassisProps) {
  const leftInstRef = useRef<THREE.Group | null>(null);
  const rightInstRef = useRef<THREE.Group | null>(null);
  const centerTieInstRef = useRef<THREE.Group | null>(null);
  const backplaneInstRef = useRef<THREE.Group | null>(null);

  const geos = useMemo(() => {
    const crownBody = chamferBox(RACK_WIDTH, 0.115, RACK_DEPTH, 0.012);
    const crownTrim = chamferBox(RACK_WIDTH + 0.02, 0.024, RACK_DEPTH + 0.02, 0.005);
    const crownVent = chamferBox(0.92, 0.014, 0.22, 0.003);
    const crownBrowLed = chamferBox(1.16, 0.016, 0.018, 0.003);
    const footPad = new THREE.CylinderGeometry(0.055, 0.068, 0.06, 12);

    const cornerPost = chamferBox(0.068, 3.58, 0.068, 0.007);
    const postTick = chamferBox(0.018, 0.009, 0.022, 0.002);
    const sideRail = chamferBox(0.026, 0.026, 1.18, 0.004);
    const sideBrace = chamferBox(0.024, 0.044, 1.22, 0.005);
    const rearTie = chamferBox(1.28, 0.038, 0.036, 0.005);

    const spinePlate = chamferBox(0.54, 3.52, 0.072, 0.009);
    const spineRib = chamferBox(0.034, 3.54, 0.092, 0.005);
    const opticalBusRail = chamferBox(0.058, 3.52, 0.054, 0.006);
    const opticalBusTrace = chamferBox(0.02, 3.48, 0.064, 0.003);
    const violetTrace = chamferBox(0.018, 3.46, 0.022, 0.003);
    const dockHousing = chamferBox(0.46, 0.095, 0.062, 0.006);
    const dockGoldBlock = chamferBox(0.24, 0.038, 0.024, 0.003);
    const dockOpticalLed = chamferBox(0.072, 0.022, 0.026, 0.003);

    const leftTrunk = createFiberTubeGeometry(
      [
        new THREE.Vector3(-0.34, 1.72, -0.02),
        new THREE.Vector3(-0.38, 0.6, -0.04),
        new THREE.Vector3(-0.38, -0.6, -0.04),
        new THREE.Vector3(-0.34, -1.72, -0.02)
      ],
      0.018,
      20,
      7
    );
    const rightTrunk = createFiberTubeGeometry(
      [
        new THREE.Vector3(0.34, 1.72, -0.02),
        new THREE.Vector3(0.38, 0.6, -0.04),
        new THREE.Vector3(0.38, -0.6, -0.04),
        new THREE.Vector3(0.34, -1.72, -0.02)
      ],
      0.018,
      20,
      7
    );
    const umbilicalTubes = SLED_HOME_Y.map((sy) =>
      createFiberTubeGeometry(
        [
          new THREE.Vector3(0.54, sy + 0.012, 0.028),
          new THREE.Vector3(0.4, sy + 0.022, 0.076),
          new THREE.Vector3(0.18, sy, 0.068)
        ],
        0.0085,
        10,
        5
      )
    );
    const crownBridge = createFiberTubeGeometry(
      [
        new THREE.Vector3(-0.52, 0.06, -0.58),
        new THREE.Vector3(-0.22, 0.12, -0.32),
        new THREE.Vector3(0.22, 0.12, -0.32),
        new THREE.Vector3(0.52, 0.06, -0.58)
      ],
      0.016,
      14,
      6
    );

    return {
      crownBody,
      crownTrim,
      crownVent,
      crownBrowLed,
      footPad,
      cornerPost,
      postTick,
      sideRail,
      sideBrace,
      rearTie,
      spinePlate,
      spineRib,
      opticalBusRail,
      opticalBusTrace,
      violetTrace,
      dockHousing,
      dockGoldBlock,
      dockOpticalLed,
      leftTrunk,
      rightTrunk,
      umbilicalTubes,
      crownBridge
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const created: THREE.InstancedMesh[] = [];

    const populateSideFrame = (container: THREE.Group | null, sideSign: -1 | 1) => {
      if (!container) return;
      const kit = new GeometryKit();
      const postX = sideSign * 0.67;
      const tickX = sideSign * 0.635;
      const railX = sideSign * 0.648;

      for (const pz of [-0.6, 0.6]) {
        dummy.position.set(postX, 0, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('post', geos.cornerPost, materials.titaniumBrushed, dummy.matrix);
      }

      for (let u = 0; u < 42; u += 1) {
        const uy = 1.7 - (u / 41) * 3.4;
        dummy.position.set(tickX, uy, 0.635);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('u-tick', geos.postTick, materials.obsidianChassis, dummy.matrix);
      }

      for (const sy of SLED_HOME_Y) {
        dummy.position.set(railX, sy - 0.068, 0.0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('rail', geos.sideRail, materials.titaniumBrushed, dummy.matrix);
      }

      for (const by of [-1.18, 0.0, 1.18]) {
        dummy.position.set(postX, by, 0.0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('brace', geos.sideBrace, materials.titaniumDark, dummy.matrix);
      }

      created.push(...kit.buildInto(container));
    };

    populateSideFrame(leftInstRef.current, -1);
    populateSideFrame(rightInstRef.current, 1);

    if (centerTieInstRef.current) {
      const kit = new GeometryKit();
      for (const by of [-1.18, 0.0, 1.18]) {
        dummy.position.set(0, by, -0.6);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('rear-tie', geos.rearTie, materials.titaniumDark, dummy.matrix);
      }
      created.push(...kit.buildInto(centerTieInstRef.current));
    }

    if (backplaneInstRef.current) {
      const kit = new GeometryKit();
      for (const rx of [-0.25, 0.25]) {
        dummy.position.set(rx, 0, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('spine-rib', geos.spineRib, materials.titaniumBrushed, dummy.matrix);
      }

      for (const ox of [-0.54, 0.54]) {
        dummy.position.set(ox, 0, 0.01);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('optical-rail', geos.opticalBusRail, materials.obsidianPanel, dummy.matrix);

        dummy.position.set(ox, 0, 0.014);
        dummy.updateMatrix();
        kit.add('optical-trace', geos.opticalBusTrace, materials.violetActive, dummy.matrix);
      }

      for (const vx of [-0.15, 0.15]) {
        dummy.position.set(vx, 0, 0.038);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('spine-trace', geos.violetTrace, materials.violetActive, dummy.matrix);
      }

      for (const sy of SLED_HOME_Y) {
        dummy.position.set(0, sy, 0.036);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('dock-housing', geos.dockHousing, materials.obsidianPanel, dummy.matrix);

        dummy.position.set(-0.04, sy, 0.066);
        dummy.updateMatrix();
        kit.add('dock-gold', geos.dockGoldBlock, materials.goldPin, dummy.matrix);
      }

      created.push(...kit.buildInto(backplaneInstRef.current));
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
      geos.crownBody.dispose();
      geos.crownTrim.dispose();
      geos.crownVent.dispose();
      geos.crownBrowLed.dispose();
      geos.footPad.dispose();
      geos.cornerPost.dispose();
      geos.postTick.dispose();
      geos.sideRail.dispose();
      geos.sideBrace.dispose();
      geos.rearTie.dispose();
      geos.spinePlate.dispose();
      geos.spineRib.dispose();
      geos.opticalBusRail.dispose();
      geos.opticalBusTrace.dispose();
      geos.violetTrace.dispose();
      geos.dockHousing.dispose();
      geos.dockGoldBlock.dispose();
      geos.dockOpticalLed.dispose();
      geos.leftTrunk.dispose();
      geos.rightTrunk.dispose();
      geos.umbilicalTubes.forEach((tube) => tube.dispose());
      geos.crownBridge.dispose();
    };
  }, [geos]);

  return (
    <>
      <group ref={crownRef} position={[0, 1.855, 0]}>
        <mesh geometry={geos.crownBody} material={materials.obsidianChassis} />
        <mesh geometry={geos.crownTrim} material={materials.titaniumBrushed} position={[0, 0.058, 0]} />
        <mesh geometry={geos.crownVent} material={materials.titaniumDark} position={[0, 0.068, 0.14]} />
        <mesh geometry={geos.crownBrowLed} material={materials.violetActive} position={[0, 0, 0.682]} />
        <mesh geometry={geos.crownBridge} material={materials.violetActive} />
      </group>

      <group ref={plinthRef} position={[0, -1.855, 0]}>
        <mesh geometry={geos.crownBody} material={materials.obsidianChassis} />
        <mesh geometry={geos.crownTrim} material={materials.titaniumBrushed} position={[0, 0.056, 0]} />
        <mesh geometry={geos.footPad} material={materials.titaniumDark} position={[-0.62, -0.055, -0.58]} />
        <mesh geometry={geos.footPad} material={materials.titaniumDark} position={[0.62, -0.055, -0.58]} />
        <mesh geometry={geos.footPad} material={materials.titaniumDark} position={[-0.62, -0.055, 0.58]} />
        <mesh geometry={geos.footPad} material={materials.titaniumDark} position={[0.62, -0.055, 0.58]} />
      </group>

      <group ref={leftFrameRef}>
        <group ref={leftInstRef} />
      </group>
      <group ref={rightFrameRef}>
        <group ref={rightInstRef} />
      </group>
      <group ref={centerTieInstRef} />

      <group ref={backplaneRef} position={[0, 0, -0.62]}>
        <mesh geometry={geos.spinePlate} material={materials.obsidianChassis} />
        <mesh geometry={geos.leftTrunk} material={materials.cableSlate} />
        <mesh geometry={geos.rightTrunk} material={materials.cableSlate} />
        {geos.umbilicalTubes.map((tubeGeo, idx) => (
          <mesh key={idx} geometry={tubeGeo} material={materials.violetActive} />
        ))}
        <group ref={backplaneInstRef} />
        {SLED_HOME_Y.map((sy, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              dockLedRefs.current[idx] = el;
            }}
            geometry={geos.dockOpticalLed}
            material={idx === 0 ? materials.violetActive : materials.violetIdle}
            position={[0.16, sy, 0.068]}
          />
        ))}
      </group>
    </>
  );
}
