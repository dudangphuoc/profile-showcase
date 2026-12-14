import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { RackSledsProps } from '../../types/RackSledsProps';
import { chamferBox, GeometryKit } from '../core/geometryKit';
import { createFiberTubeGeometry, SLED_HOME_Y } from '../core/rackGeometry';

export function RackSledsGroup({
  materials,
  sledRefs,
  sledCoverRefs,
  sledLedRefs,
  sledFiberRefs
}: RackSledsProps) {
  const sledDetailRefs = useRef<Array<THREE.Group | null>>(
    Array.from({ length: SLED_HOME_Y.length }, () => null)
  );

  const geos = useMemo(() => {
    const baseTray = chamferBox(1.22, 0.016, 1.12, 0.004);
    const sideWallFront = chamferBox(0.018, 0.142, 0.82, 0.004);
    const sideVentRail = chamferBox(0.018, 0.022, 0.28, 0.003);
    const sideVentPost = chamferBox(0.018, 0.142, 0.024, 0.003);
    const rearWall = chamferBox(1.2, 0.142, 0.018, 0.004);
    const frontBezel = chamferBox(1.22, 0.156, 0.028, 0.005);
    const topShroudFront = chamferBox(1.22, 0.014, 0.24, 0.003);
    const topShroudRear = chamferBox(1.22, 0.014, 0.56, 0.003);
    const topWindowGlass = chamferBox(1.12, 0.008, 0.3, 0.002);
    const pcbPlane = chamferBox(1.14, 0.012, 1.02, 0.002);

    const railRunner = chamferBox(0.022, 0.02, 1.14, 0.003);
    const handlePost = chamferBox(0.02, 0.11, 0.056, 0.004);
    const handleBar = chamferBox(0.022, 0.118, 0.018, 0.004);
    const frontLedBar = chamferBox(0.11, 0.018, 0.014, 0.003);
    const rearBlindPin = chamferBox(0.24, 0.034, 0.032, 0.003);
    const dimmStick = chamferBox(0.012, 0.054, 0.24, 0.002);
    const smdBlock = chamferBox(0.038, 0.026, 0.038, 0.003);
    const heatsinkFin = chamferBox(0.01, 0.072, 0.26, 0.002);
    const heatsinkBase = chamferBox(0.22, 0.018, 0.28, 0.003);
    const internalFiber = createFiberTubeGeometry(
      [
        new THREE.Vector3(0.42, 0.01, 0.48),
        new THREE.Vector3(0.46, 0.032, 0.05),
        new THREE.Vector3(0.16, 0.024, -0.52)
      ],
      0.011,
      14,
      6
    );
    const internalFiberCross = createFiberTubeGeometry(
      [
        new THREE.Vector3(-0.44, 0.008, 0.48),
        new THREE.Vector3(-0.16, 0.026, 0.14),
        new THREE.Vector3(0.12, 0.022, -0.22),
        new THREE.Vector3(-0.04, 0.014, -0.52)
      ],
      0.01,
      14,
      6
    );
    const internalBusTrace = chamferBox(0.92, 0.008, 0.028, 0.002);

    const oledScreen = chamferBox(0.32, 0.076, 0.012, 0.003);
    const breakerToggle = chamferBox(0.024, 0.042, 0.024, 0.003);
    const sfpCage = chamferBox(0.046, 0.032, 0.034, 0.003);
    const sfpTiny = chamferBox(0.028, 0.028, 0.032, 0.002);
    const bladeFace = chamferBox(0.116, 0.132, 0.036, 0.004);
    const bladeLever = chamferBox(0.088, 0.014, 0.024, 0.002);
    const qsfpPort = chamferBox(0.088, 0.048, 0.038, 0.004);
    const nvmeCaddy = chamferBox(0.072, 0.056, 0.036, 0.003);
    const nvmeLatch = chamferBox(0.056, 0.012, 0.018, 0.002);
    const nvramCap = new THREE.CylinderGeometry(0.026, 0.026, 0.068, 10);
    const controllerBox = chamferBox(0.46, 0.114, 0.04, 0.005);
    const smaJack = new THREE.CylinderGeometry(0.016, 0.016, 0.042, 10);
    smaJack.rotateX(Math.PI / 2);
    const dspPin = new THREE.CylinderGeometry(0.009, 0.009, 0.078, 6);
    const polyBay = chamferBox(0.24, 0.116, 0.036, 0.004);
    const polyCylinder = new THREE.CylinderGeometry(0.034, 0.034, 0.092, 12);
    const aiSinkBlock = chamferBox(0.38, 0.078, 0.42, 0.005);
    const nvlinkBridge = chamferBox(0.32, 0.024, 0.12, 0.004);
    const hbmModule = chamferBox(0.14, 0.082, 0.34, 0.004);
    const aclGateBar = chamferBox(1.06, 0.022, 0.022, 0.003);
    const graphNode = new THREE.SphereGeometry(0.024, 10, 10);
    const ocrLensRing = new THREE.TorusGeometry(0.038, 0.009, 8, 18);
    const ocrLensGlass = new THREE.CylinderGeometry(0.034, 0.034, 0.014, 14);
    ocrLensGlass.rotateX(Math.PI / 2);
    const hsmVault = chamferBox(0.38, 0.118, 0.048, 0.006);
    const psuUnit = chamferBox(0.48, 0.128, 0.054, 0.006);
    const psuBail = chamferBox(0.22, 0.016, 0.048, 0.003);

    return {
      baseTray,
      sideWallFront,
      sideVentRail,
      sideVentPost,
      rearWall,
      frontBezel,
      topShroudFront,
      topShroudRear,
      topWindowGlass,
      pcbPlane,
      railRunner,
      handlePost,
      handleBar,
      frontLedBar,
      rearBlindPin,
      dimmStick,
      smdBlock,
      heatsinkFin,
      heatsinkBase,
      internalFiber,
      internalFiberCross,
      internalBusTrace,
      oledScreen,
      breakerToggle,
      sfpCage,
      sfpTiny,
      bladeFace,
      bladeLever,
      qsfpPort,
      nvmeCaddy,
      nvmeLatch,
      nvramCap,
      controllerBox,
      smaJack,
      dspPin,
      polyBay,
      polyCylinder,
      aiSinkBlock,
      nvlinkBridge,
      hbmModule,
      aclGateBar,
      graphNode,
      ocrLensRing,
      ocrLensGlass,
      hsmVault,
      psuUnit,
      psuBail
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const created: THREE.InstancedMesh[] = [];

    const addSharedInternals = (kit: GeometryKit) => {
      for (const sx of [-0.605, 0.605]) {
        dummy.position.set(sx, 0, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('rail-runner', geos.railRunner, materials.titaniumBrushed, dummy.matrix);

        for (const vy of [-0.06, 0.06]) {
          dummy.position.set(sx * 0.992, vy, -0.41);
          dummy.updateMatrix();
          kit.add('vent-rail', geos.sideVentRail, materials.titaniumDark, dummy.matrix);
        }
        for (const vz of [-0.34, -0.44, -0.53]) {
          dummy.position.set(sx * 0.992, 0, vz);
          dummy.updateMatrix();
          kit.add('vent-post', geos.sideVentPost, materials.titaniumDark, dummy.matrix);
        }
      }

      for (const hx of [-0.575, 0.575]) {
        dummy.position.set(hx, 0, 0.585);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('handle-post', geos.handlePost, materials.titaniumDark, dummy.matrix);

        dummy.position.set(hx, 0, 0.616);
        dummy.updateMatrix();
        kit.add('handle-bar', geos.handleBar, materials.titaniumBrushed, dummy.matrix);
      }

      dummy.position.set(-0.04, 0, -0.562);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      kit.add('rear-pin', geos.rearBlindPin, materials.goldPin, dummy.matrix);

      for (let d = 0; d < 6; d += 1) {
        dummy.position.set(-0.42 + d * 0.055, -0.022, -0.22);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('dimm', geos.dimmStick, materials.titaniumDark, dummy.matrix);
      }

      for (let c = 0; c < 4; c += 1) {
        dummy.position.set(0.24 + c * 0.068, -0.038, -0.34);
        dummy.updateMatrix();
        kit.add('smd', geos.smdBlock, materials.goldPin, dummy.matrix);
      }

      for (const tz of [-0.08, 0.28]) {
        dummy.position.set(0, -0.047, tz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('pcb-trace', geos.internalBusTrace, materials.violetIdle, dummy.matrix);
      }
    };

    const addSkivedHeatsink = (kit: GeometryKit, cx: number, cz: number, finCount = 8) => {
      dummy.position.set(cx, -0.046, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      kit.add('hs-base', geos.heatsinkBase, materials.titaniumDark, dummy.matrix);

      for (let f = 0; f < finCount; f += 1) {
        const fx = cx - 0.095 + (f / Math.max(1, finCount - 1)) * 0.19;
        dummy.position.set(fx, -0.008, cz);
        dummy.updateMatrix();
        kit.add('hs-fin', geos.heatsinkFin, materials.titaniumBrushed, dummy.matrix);
      }
    };

    for (let idx = 0; idx < SLED_HOME_Y.length; idx += 1) {
      const container = sledDetailRefs.current[idx];
      if (!container) continue;

      const kit = new GeometryKit();
      addSharedInternals(kit);

      if (idx === 0) {
        for (const sx of [-0.26, 0.16]) {
          dummy.position.set(sx, 0.005, 0.578);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('oled', geos.oledScreen, materials.glassTint, dummy.matrix);
        }
        for (let b = 0; b < 8; b += 1) {
          dummy.position.set(-0.46 + b * 0.09, -0.015, 0.584);
          dummy.updateMatrix();
          kit.add('breaker', geos.breakerToggle, materials.titaniumBrushed, dummy.matrix);
        }
        addSkivedHeatsink(kit, -0.18, 0.12, 7);
        addSkivedHeatsink(kit, 0.18, 0.12, 7);
      } else if (idx === 1) {
        for (let row = 0; row < 2; row += 1) {
          for (let col = 0; col < 16; col += 1) {
            dummy.position.set(-0.48 + col * 0.06, -0.025 + row * 0.048, 0.58);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            kit.add(
              col % 4 === 0 ? 'sfp-gold' : 'sfp-ti',
              geos.sfpCage,
              col % 4 === 0 ? materials.goldPin : materials.titaniumBrushed,
              dummy.matrix
            );
          }
        }
        addSkivedHeatsink(kit, 0, 0.08, 10);
      } else if (idx === 2) {
        for (let b = 0; b < 8; b += 1) {
          const bx = -0.455 + b * 0.13;
          dummy.position.set(bx, 0, 0.578);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('blade-face', geos.bladeFace, materials.sledFaceplate, dummy.matrix);

          dummy.position.set(bx, -0.042, 0.6);
          dummy.updateMatrix();
          kit.add('blade-lever', geos.bladeLever, materials.obsidianChassis, dummy.matrix);

          dummy.position.set(bx, -0.01, 0.12);
          dummy.updateMatrix();
          kit.add('blade-fin', geos.heatsinkFin, materials.titaniumBrushed, dummy.matrix);
        }
      } else if (idx === 3) {
        for (let p = 0; p < 8; p += 1) {
          const px = -0.42 + p * 0.112;
          dummy.position.set(px, 0, 0.582);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('qsfp', geos.qsfpPort, materials.titaniumBrushed, dummy.matrix);

          dummy.position.set(px, 0.04, 0.592);
          dummy.updateMatrix();
          kit.add('qsfp-pin', geos.smaJack, materials.goldPin, dummy.matrix);
        }
        addSkivedHeatsink(kit, -0.22, 0.1, 8);
        addSkivedHeatsink(kit, 0.22, 0.1, 8);
      } else if (idx === 4) {
        dummy.position.set(-0.18, 0.01, 0.582);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('bff-glass', geos.oledScreen, materials.glassTint, dummy.matrix);

        for (let p = 0; p < 6; p += 1) {
          dummy.position.set(0.06 + p * 0.072, -0.005, 0.582);
          dummy.updateMatrix();
          kit.add('bff-sfp', geos.sfpCage, materials.titaniumBrushed, dummy.matrix);
        }
        addSkivedHeatsink(kit, 0, 0.14, 9);
      } else if (idx === 5) {
        for (let row = 0; row < 2; row += 1) {
          for (let col = 0; col < 12; col += 1) {
            const nx = -0.46 + col * 0.082;
            const ny = -0.034 + row * 0.068;
            dummy.position.set(nx, ny, 0.582);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            kit.add('nvme-caddy', geos.nvmeCaddy, materials.sledFaceplate, dummy.matrix);

            dummy.position.set(nx, ny - 0.016, 0.602);
            dummy.updateMatrix();
            kit.add('nvme-latch', geos.nvmeLatch, materials.titaniumBrushed, dummy.matrix);
          }
        }
        addSkivedHeatsink(kit, -0.24, 0.05, 6);
        addSkivedHeatsink(kit, 0.24, 0.05, 6);
      } else if (idx === 6) {
        for (let p = 0; p < 8; p += 1) {
          dummy.position.set(-0.44 + p * 0.118, 0.005, 0.584);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('broker-qsfp', geos.qsfpPort, materials.titaniumBrushed, dummy.matrix);
        }
        for (let cap = 0; cap < 8; cap += 1) {
          dummy.position.set(-0.32 + cap * 0.09, -0.014, 0.16);
          dummy.updateMatrix();
          kit.add('nvram-cap', geos.nvramCap, materials.goldPin, dummy.matrix);
        }
      } else if (idx === 7) {
        for (const cx of [-0.26, 0.26]) {
          dummy.position.set(cx, 0, 0.582);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('ctrl-box', geos.controllerBox, materials.sledFaceplate, dummy.matrix);
          addSkivedHeatsink(kit, cx, 0.12, 7);
        }
        dummy.position.set(0, 0, 0.594);
        dummy.updateMatrix();
        kit.add('sync-bar', geos.bladeLever, materials.goldPin, dummy.matrix);
      } else if (idx === 8) {
        for (let ch = 0; ch < 16; ch += 1) {
          const cx = -0.465 + ch * 0.06;
          dummy.position.set(cx, ch % 2 === 0 ? 0.022 : -0.022, 0.588);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('sma', geos.smaJack, materials.goldPin, dummy.matrix);
        }
        for (const gx of [-0.36, -0.12, 0.12, 0.36]) {
          for (let px = -1; px <= 1; px += 1) {
            for (let pz = -1; pz <= 1; pz += 1) {
              dummy.position.set(gx + px * 0.042, -0.01, 0.12 + pz * 0.052);
              dummy.rotation.set(0, 0, 0);
              dummy.updateMatrix();
              kit.add('dsp-pin', geos.dspPin, materials.titaniumBrushed, dummy.matrix);
            }
          }
        }
      } else if (idx === 9) {
        for (let b = 0; b < 4; b += 1) {
          const bx = -0.39 + b * 0.26;
          dummy.position.set(bx, 0, 0.582);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add(
            b % 2 === 0 ? 'poly-face' : 'poly-dark',
            geos.polyBay,
            b % 2 === 0 ? materials.sledFaceplate : materials.obsidianPanel,
            dummy.matrix
          );
        }
        addSkivedHeatsink(kit, -0.15, 0.12, 8);
        for (const cx of [0.22, 0.34, 0.46]) {
          dummy.position.set(cx, -0.008, 0.12);
          dummy.updateMatrix();
          kit.add('poly-cyl', geos.polyCylinder, materials.goldPin, dummy.matrix);
        }
      } else if (idx === 10) {
        for (const ax of [-0.26, 0.26]) {
          dummy.position.set(ax, -0.008, 0.12);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('ai-sink', geos.aiSinkBlock, materials.titaniumBrushed, dummy.matrix);
        }
        dummy.position.set(0, 0.036, 0.12);
        dummy.updateMatrix();
        kit.add('nvlink', geos.nvlinkBridge, materials.violetActive, dummy.matrix);
        for (let v = 0; v < 10; v += 1) {
          dummy.position.set(-0.42 + v * 0.09, 0, 0.582);
          dummy.updateMatrix();
          kit.add('ai-vent', geos.breakerToggle, materials.titaniumDark, dummy.matrix);
        }
      } else if (idx === 11) {
        for (let m = 0; m < 4; m += 1) {
          const mx = -0.36 + m * 0.24;
          dummy.position.set(mx, -0.008, 0.12);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('hbm', geos.hbmModule, materials.glassTint, dummy.matrix);

          dummy.position.set(mx, 0.038, 0.12);
          dummy.updateMatrix();
          kit.add('graph-node', geos.graphNode, materials.goldPin, dummy.matrix);
        }
        dummy.position.set(0, 0.014, 0.594);
        dummy.updateMatrix();
        kit.add('acl-bar', geos.aclGateBar, materials.violetActive, dummy.matrix);
      } else if (idx === 12) {
        for (const nx of [-0.26, 0.26]) {
          dummy.position.set(nx, 0, 0.582);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('pos-node', geos.controllerBox, materials.sledFaceplate, dummy.matrix);
        }
        for (const mx of [-0.08, 0.08]) {
          dummy.position.set(mx, 0.006, 0.596);
          dummy.updateMatrix();
          kit.add('pos-meter', geos.smaJack, materials.goldPin, dummy.matrix);
        }
        addSkivedHeatsink(kit, -0.22, 0.1, 6);
        addSkivedHeatsink(kit, 0.22, 0.1, 6);
      } else if (idx === 13) {
        for (const lx of [-0.34, -0.14]) {
          dummy.position.set(lx, 0, 0.59);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('ocr-ring', geos.ocrLensRing, materials.titaniumBrushed, dummy.matrix);

          dummy.position.set(lx, 0, 0.584);
          dummy.updateMatrix();
          kit.add('ocr-glass', geos.ocrLensGlass, materials.glassTint, dummy.matrix);
        }
        dummy.position.set(0.24, 0, 0.586);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        kit.add('hsm', geos.hsmVault, materials.sledFaceplate, dummy.matrix);

        dummy.position.set(0.24, 0, 0.614);
        dummy.updateMatrix();
        kit.add('hsm-lock', geos.smaJack, materials.goldPin, dummy.matrix);
        addSkivedHeatsink(kit, 0, 0.1, 8);
      } else if (idx === 14) {
        for (let row = 0; row < 2; row += 1) {
          for (let col = 0; col < 24; col += 1) {
            dummy.position.set(-0.48 + col * 0.036, -0.022 + row * 0.044, 0.582);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            kit.add('mesh-sfp', geos.sfpTiny, materials.titaniumBrushed, dummy.matrix);
          }
        }
        dummy.position.set(0.45, 0, 0.584);
        dummy.updateMatrix();
        kit.add('otel-mod', geos.qsfpPort, materials.violetActive, dummy.matrix);
        addSkivedHeatsink(kit, 0, 0.1, 9);
      } else {
        for (const px of [-0.27, 0.27]) {
          dummy.position.set(px, 0, 0.586);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          kit.add('psu-unit', geos.psuUnit, materials.sledFaceplate, dummy.matrix);

          dummy.position.set(px, -0.03, 0.625);
          dummy.updateMatrix();
          kit.add('psu-bail', geos.psuBail, materials.goldPin, dummy.matrix);
        }
        addSkivedHeatsink(kit, -0.24, 0.1, 7);
        addSkivedHeatsink(kit, 0.24, 0.1, 7);
      }

      created.push(...kit.buildInto(container));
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
      Object.values(geos).forEach((geo) => geo.dispose());
    };
  }, [geos]);

  return (
    <>
      {SLED_HOME_Y.map((homeY, idx) => (
        <group
          key={idx}
          ref={(el) => {
            sledRefs.current[idx] = el;
          }}
          position={[0, homeY, 0]}
        >
          <mesh geometry={geos.baseTray} material={materials.obsidianChassis} position={[0, -0.072, 0]} />
          <mesh geometry={geos.sideWallFront} material={materials.obsidianCover} position={[-0.6, 0, 0.14]} />
          <mesh geometry={geos.sideWallFront} material={materials.obsidianCover} position={[0.6, 0, 0.14]} />
          <mesh geometry={geos.rearWall} material={materials.obsidianChassis} position={[0, 0, -0.55]} />
          <mesh geometry={geos.frontBezel} material={materials.obsidianChassis} position={[0, 0, 0.56]} />
          <group
            ref={(el) => {
              sledCoverRefs.current[idx] = el;
            }}
          >
            <mesh geometry={geos.topShroudFront} material={materials.obsidianCover} position={[0, 0.072, 0.43]} />
            <mesh geometry={geos.topShroudRear} material={materials.obsidianCover} position={[0, 0.072, -0.27]} />
            <mesh geometry={geos.topWindowGlass} material={materials.glassTint} position={[0, 0.074, 0.14]} />
          </group>
          <mesh geometry={geos.pcbPlane} material={materials.pcbBoard} position={[0, -0.056, -0.01]} />

          <mesh
            ref={(el) => {
              sledLedRefs.current[idx] = el;
            }}
            geometry={geos.frontLedBar}
            material={idx === 0 ? materials.violetActive : materials.violetIdle}
            position={[0.47, 0.054, 0.584]}
          />
          <mesh
            ref={(el) => {
              sledFiberRefs.current[idx] = el;
            }}
            geometry={geos.internalFiber}
            material={idx === 0 ? materials.violetActive : materials.violetIdle}
          />
          <mesh geometry={geos.internalFiberCross} material={materials.violetIdle} />

          <group
            ref={(el) => {
              sledDetailRefs.current[idx] = el;
            }}
          />
        </group>
      ))}
    </>
  );
}
