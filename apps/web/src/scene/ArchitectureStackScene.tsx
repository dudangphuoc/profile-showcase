import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import * as THREE from 'three';
import { RUNTIME_BLADES, SESSIONS } from '../data/showcaseData';
import {
  resolveBladeFromSession,
  resolveSessionFromProgress,
  spatialStore
} from '../store/spatialStore';
import type { LeaderAnchorData } from '../types/LeaderAnchorData';
import type { RuntimePrismId } from '../types/RuntimePrismId';
import type { StackSceneProps } from '../types/StackSceneProps';
import { buildStudioEnvironment } from './core/buildStudioEnvironment';
import {
  createFloorContactShadowMap,
  createFloorRadialAlphaMap,
  createStudioTileMap
} from './core/canvasTextures';
import { createMaterialSet } from './core/materials';
import { Tier1EdgeMeshChassis } from './layers/Tier1EdgeMeshChassis';
import { Tier2PolyglotPersistence } from './layers/Tier2PolyglotPersistence';
import { Tier3BrokerMessagingBus } from './layers/Tier3BrokerMessagingBus';
import { Tier4StreamIngestionRotor } from './layers/Tier4StreamIngestionRotor';
import { Tier5PolyglotComputeBay } from './layers/Tier5PolyglotComputeBay';
import { Tier6HybridGroundingMatrix } from './layers/Tier6HybridGroundingMatrix';
import { Tier7ControlPlaneCanopy } from './layers/Tier7ControlPlaneCanopy';

const HOME_Y = {
  t1: -0.78,
  t2: -0.6,
  t3: -0.44,
  t4: -0.28,
  t5: -0.1,
  t6: 0.08,
  t7: 0.24
};

const EXPLODED_Y = {
  t1: -0.78,
  t2: -0.36,
  t3: 0.04,
  t4: 0.44,
  t5: 0.86,
  t6: 1.3,
  t7: 1.72
};

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function StackRigAndAssembly({
  onSelectBladeSession,
  stageContainerRef
}: {
  onSelectBladeSession: (id: RuntimePrismId) => void;
  stageContainerRef: RefObject<HTMLDivElement | null>;
}) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const stackRootRef = useRef<THREE.Group | null>(null);
  const t1Ref = useRef<THREE.Group | null>(null);
  const t2Ref = useRef<THREE.Group | null>(null);
  const t3Ref = useRef<THREE.Group | null>(null);
  const t4Ref = useRef<THREE.Group | null>(null);
  const t5Ref = useRef<THREE.Group | null>(null);
  const t6Ref = useRef<THREE.Group | null>(null);
  const t7Ref = useRef<THREE.Group | null>(null);

  const smoothedProgressRef = useRef(0);
  const smoothedLookRef = useRef(new THREE.Vector3(-0.42, 0.44, 0));
  const desiredCamRef = useRef(new THREE.Vector3(4.35, 2.35, 5.15));
  const desiredLookRef = useRef(new THREE.Vector3(-0.42, 0.44, 0));
  const projVecRef = useRef(new THREE.Vector3());
  const dirVecRef = useRef(new THREE.Vector3());
  const forwardVecRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());
  const upVecRef = useRef(new THREE.Vector3());
  const relVecRef = useRef(new THREE.Vector3());
  const cornerVecRef = useRef(new THREE.Vector3());
  const stageBoxRef = useRef(new THREE.Box3());
  const tierBoxRef = useRef(new THREE.Box3());

  const smoothedViewOffsetYRef = useRef(0);
  const appliedViewOffsetYRef = useRef(Number.NaN);
  const appliedViewWidthRef = useRef(0);
  const appliedViewHeightRef = useRef(0);
  const hasViewOffsetRef = useRef(false);

  const studio = useMemo(() => buildStudioEnvironment(gl), [gl]);
  const materials = useMemo(() => createMaterialSet(studio.envTexture), [studio.envTexture]);
  const floorTileMap = useMemo(() => createStudioTileMap(), []);
  const floorAlphaMap = useMemo(() => createFloorRadialAlphaMap(), []);
  const floorShadowMap = useMemo(() => createFloorContactShadowMap(), []);

  useLayoutEffect(() => {
    if (t1Ref.current) t1Ref.current.position.set(0, EXPLODED_Y.t1, 0);
    if (t2Ref.current) t2Ref.current.position.set(0, EXPLODED_Y.t2, 0);
    if (t3Ref.current) t3Ref.current.position.set(0, EXPLODED_Y.t3, 0);
    if (t4Ref.current) t4Ref.current.position.set(0, EXPLODED_Y.t4, 0);
    if (t5Ref.current) t5Ref.current.position.set(0, EXPLODED_Y.t5, 0);
    if (t6Ref.current) t6Ref.current.position.set(0, EXPLODED_Y.t6, 0);
    if (t7Ref.current) t7Ref.current.position.set(0, EXPLODED_Y.t7, 0);
  }, []);

  useEffect(() => {
    spatialStore.requestRender = () => {
      invalidate();
    };
    invalidate();
    return () => {
      spatialStore.requestRender = () => {};
    };
  }, [invalidate]);

  useEffect(() => {
    scene.environment = studio.envTexture;
    invalidate();
    return () => {
      scene.environment = null;
      materials.dispose();
      floorTileMap.dispose();
      floorAlphaMap.dispose();
      floorShadowMap.dispose();
      studio.dispose();
    };
  }, [floorAlphaMap, floorShadowMap, floorTileMap, invalidate, materials, scene, studio]);

  useEffect(() => {
    invalidate();
  }, [size.width, size.height, invalidate]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = spatialStore.reducedMotion ? 1 : 1 - Math.exp(-15 * dt);
    let moving = false;

    const trackLerp = (current: number, target: number, factor: number, epsilon = 0.003): number => {
      const diff = Math.abs(target - current);
      if (diff < epsilon || factor >= 1) {
        return target;
      }
      moving = true;
      return THREE.MathUtils.lerp(current, target, factor);
    };

    smoothedProgressRef.current = trackLerp(
      smoothedProgressRef.current,
      spatialStore.progress,
      alpha
    );
    const p = smoothedProgressRef.current;
    const sessionIndex = resolveSessionFromProgress(p);
    const manualExplode = spatialStore.manualExplode;
    const manualXray = spatialStore.xrayMode;
    const autoXray = manualExplode === null && sessionIndex === 12;
    const effectiveXray = manualXray || autoXray;

    const targetShellOpacity = manualXray ? 0.14 : autoXray ? 0.16 : 1.0;
    [materials.cowlShell, materials.shroudShell].forEach((mat, idx) => {
      const applyTransparent = idx === 0 ? effectiveXray : manualXray;
      const targetOpacity = idx === 0 ? targetShellOpacity : manualXray ? 0.16 : 1.0;
      if (mat.transparent !== applyTransparent) {
        mat.transparent = applyTransparent;
        mat.depthWrite = !applyTransparent;
        mat.needsUpdate = true;
        moving = true;
      }
      mat.opacity = trackLerp(mat.opacity, targetOpacity, alpha);
    });

    const isMobile = size.width < 768;
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isMobile ? 38 : 32;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
        moving = true;
      }
    }

    let y1 = HOME_Y.t1;
    let y2 = HOME_Y.t2;
    let y3 = HOME_Y.t3;
    let y4 = HOME_Y.t4;
    let y5 = HOME_Y.t5;
    let y6 = HOME_Y.t6;
    let y7 = HOME_Y.t7;

    let targetVaultLift = 0;
    let targetQuadrantSplit = 0;
    let targetFinLift = 0;
    let targetBladeTeardown = 0;
    let targetSlabFan = 0;
    let targetCartridgeSeat = 1;
    let targetCamLockClose = 0;

    if (manualExplode !== null && manualExplode > 0.01) {
      const e = manualExplode;
      y1 = EXPLODED_Y.t1;
      y2 = THREE.MathUtils.lerp(HOME_Y.t2, EXPLODED_Y.t2, e);
      y3 = THREE.MathUtils.lerp(HOME_Y.t3, EXPLODED_Y.t3, e);
      y4 = THREE.MathUtils.lerp(HOME_Y.t4, EXPLODED_Y.t4, e);
      y5 = THREE.MathUtils.lerp(HOME_Y.t5, EXPLODED_Y.t5, e);
      y6 = THREE.MathUtils.lerp(HOME_Y.t6, EXPLODED_Y.t6, e);
      y7 = THREE.MathUtils.lerp(HOME_Y.t7, EXPLODED_Y.t7, e);
      targetVaultLift = 0.65 * e;
      targetQuadrantSplit = 0.65 * e;
      targetFinLift = 0.65 * e;
      targetBladeTeardown = 0.75 * e;
      targetSlabFan = 0.8 * e;
      targetCartridgeSeat = 1 - 0.85 * e;
    } else if (sessionIndex === 0) {
      y1 = EXPLODED_Y.t1;
      y2 = EXPLODED_Y.t2;
      y3 = EXPLODED_Y.t3;
      y4 = EXPLODED_Y.t4;
      y5 = EXPLODED_Y.t5;
      y6 = EXPLODED_Y.t6;
      y7 = EXPLODED_Y.t7;
      targetCartridgeSeat = 0.25;
    } else if (sessionIndex === 1) {
      y1 = HOME_Y.t1;
      y2 = 2.05;
      y3 = 2.45;
      y4 = 2.85;
      y5 = 3.25;
      y6 = 3.65;
      y7 = 4.05;
    } else if (sessionIndex === 2) {
      const seat = smoothStep(0.14, 0.165, p);
      y1 = HOME_Y.t1;
      y2 = THREE.MathUtils.lerp(0.75, HOME_Y.t2, seat);
      y3 = 2.25;
      y4 = 2.65;
      y5 = 3.05;
      y6 = 3.45;
      y7 = 3.85;
      targetVaultLift = smoothStep(0.145, 0.17, p);
    } else if (sessionIndex === 3) {
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = 2.25;
      y4 = 2.65;
      y5 = 3.05;
      y6 = 3.45;
      y7 = 3.85;
      targetQuadrantSplit = smoothStep(0.212, 0.235, p);
    } else if (sessionIndex === 4) {
      const seat = smoothStep(0.28, 0.305, p);
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = THREE.MathUtils.lerp(0.9, HOME_Y.t3, seat);
      y4 = 2.35;
      y5 = 2.75;
      y6 = 3.15;
      y7 = 3.55;
    } else if (sessionIndex === 5) {
      const seat = smoothStep(0.35, 0.375, p);
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = HOME_Y.t3;
      y4 = THREE.MathUtils.lerp(1.05, HOME_Y.t4, seat);
      y5 = 2.45;
      y6 = 2.85;
      y7 = 3.25;
      targetFinLift = smoothStep(0.355, 0.382, p);
    } else if (sessionIndex >= 6 && sessionIndex <= 9) {
      const seat = smoothStep(0.42, 0.445, p);
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = HOME_Y.t3;
      y4 = HOME_Y.t4;
      y5 = THREE.MathUtils.lerp(1.2, HOME_Y.t5, seat);
      y6 = 2.55;
      y7 = 3.05;
      targetBladeTeardown = 1.0;
    } else if (sessionIndex === 10) {
      const seat = smoothStep(0.71, 0.735, p);
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = HOME_Y.t3;
      y4 = HOME_Y.t4;
      y5 = HOME_Y.t5;
      y6 = THREE.MathUtils.lerp(1.35, HOME_Y.t6, seat);
      y7 = 2.75;
      targetSlabFan = smoothStep(0.718, 0.748, p);
    } else if (sessionIndex === 11) {
      const seat = smoothStep(0.78, 0.805, p);
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = HOME_Y.t3;
      y4 = HOME_Y.t4;
      y5 = HOME_Y.t5;
      y6 = HOME_Y.t6;
      y7 = THREE.MathUtils.lerp(1.5, HOME_Y.t7, seat);
      targetCartridgeSeat = smoothStep(0.79, 0.835, p);
    } else if (sessionIndex === 12) {
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = HOME_Y.t3;
      y4 = HOME_Y.t4;
      y5 = HOME_Y.t5;
      y6 = HOME_Y.t6;
      y7 = HOME_Y.t7;
      targetCartridgeSeat = 1;
    } else {
      y1 = HOME_Y.t1;
      y2 = HOME_Y.t2;
      y3 = HOME_Y.t3;
      y4 = HOME_Y.t4;
      y5 = HOME_Y.t5;
      y6 = HOME_Y.t6;
      y7 = HOME_Y.t7;
      targetCartridgeSeat = 1;
      targetCamLockClose = smoothStep(0.935, 0.97, p);
    }

    const liftParked = (targetY: number): number =>
      isMobile && targetY > 1.9 ? targetY + 7.5 : targetY;

    const finalY1 = liftParked(y1);
    const finalY2 = liftParked(y2);
    const finalY3 = liftParked(y3);
    const finalY4 = liftParked(y4);
    const finalY5 = liftParked(y5);
    const finalY6 = liftParked(y6);
    const finalY7 = liftParked(y7);

    let targetCanopyLift = 0.16;
    if (manualExplode !== null && manualExplode > 0.01) {
      targetCanopyLift = 0.24 * manualExplode;
    } else if (sessionIndex === 11) {
      targetCanopyLift = isMobile ? 0.72 : 1.45;
    } else if (sessionIndex === 12) {
      targetCanopyLift = 0.22;
    } else if (sessionIndex === 13) {
      targetCanopyLift = 0.06;
    }

    const activeBlade =
      manualExplode !== null && manualExplode > 0.01
        ? 'dotnet'
        : resolveBladeFromSession(sessionIndex);
    if (spatialStore.activeBlade !== activeBlade) {
      spatialStore.activeBlade = activeBlade;
      moving = true;
    }

    spatialStore.vaultLift = trackLerp(spatialStore.vaultLift, targetVaultLift, alpha);
    spatialStore.quadrantSplit = trackLerp(spatialStore.quadrantSplit, targetQuadrantSplit, alpha);
    spatialStore.finLift = trackLerp(spatialStore.finLift, targetFinLift, alpha);
    spatialStore.bladeTeardown = trackLerp(spatialStore.bladeTeardown, targetBladeTeardown, alpha);
    spatialStore.slabFan = trackLerp(spatialStore.slabFan, targetSlabFan, alpha);
    spatialStore.cartridgeSeat = trackLerp(spatialStore.cartridgeSeat, targetCartridgeSeat, alpha);
    spatialStore.camLockClose = trackLerp(spatialStore.camLockClose, targetCamLockClose, alpha);
    spatialStore.canopyLift = trackLerp(spatialStore.canopyLift, targetCanopyLift, alpha);

    const tierPairs: Array<[{ current: THREE.Group | null }, number, number]> = [
      [t1Ref, finalY1, y1],
      [t2Ref, finalY2, y2],
      [t3Ref, finalY3, y3],
      [t4Ref, finalY4, y4],
      [t5Ref, finalY5, y5],
      [t6Ref, finalY6, y6],
      [t7Ref, finalY7, y7]
    ];

    for (const [ref, finalY] of tierPairs) {
      if (ref.current) {
        ref.current.position.y = trackLerp(ref.current.position.y, finalY, alpha);
        ref.current.visible = !(isMobile && ref.current.position.y > 4.5);
      }
    }

    const targetYaw = isMobile ? spatialStore.targetYaw : 0;
    spatialStore.userYaw = trackLerp(spatialStore.userYaw, targetYaw, alpha);
    if (stackRootRef.current) {
      stackRootRef.current.rotation.y = spatialStore.userYaw;
      stackRootRef.current.updateMatrixWorld(true);
    }

    const mobileZoom = isMobile ? 1.55 : 0;
    const aspect = size.width / Math.max(1, size.height);
    const clampedAspect = Math.max(1.3, Math.min(2.45, aspect));
    const wideShift = isMobile ? 0 : -(0.52 + (clampedAspect - 1.3) * 0.44);
    const closeShift = isMobile ? 0 : -(0.38 + (clampedAspect - 1.3) * 0.24);
    const bladeShift = isMobile ? 0 : -(0.28 + (clampedAspect - 1.3) * 0.2);

    if (manualExplode !== null && manualExplode > 0.01) {
      desiredCamRef.current.set(4.45, 2.45, 5.25 + mobileZoom);
      desiredLookRef.current.set(wideShift, 0.46, 0);
    } else if (sessionIndex === 0) {
      desiredCamRef.current.set(4.35, 2.35, 5.15 + mobileZoom);
      desiredLookRef.current.set(wideShift, isMobile ? 0.16 : 0.44, 0);
    } else if (sessionIndex === 1) {
      desiredCamRef.current.set(2.45, 1.38, 2.65 + mobileZoom * 0.8);
      desiredLookRef.current.set(closeShift, -0.68, 0);
    } else if (sessionIndex === 2) {
      desiredCamRef.current.set(2.35, 1.32, 2.55 + mobileZoom * 0.8);
      desiredLookRef.current.set(closeShift, -0.44, 0.14);
    } else if (sessionIndex === 3) {
      desiredCamRef.current.set(2.4, 1.56, 2.48 + mobileZoom * 0.8);
      desiredLookRef.current.set(closeShift, -0.36, 0);
    } else if (sessionIndex === 4) {
      desiredCamRef.current.set(2.32, 1.52, 2.42 + mobileZoom * 0.8);
      desiredLookRef.current.set(closeShift, -0.26, 0);
    } else if (sessionIndex === 5) {
      desiredCamRef.current.set(2.36, 1.55, 2.45 + mobileZoom * 0.8);
      desiredLookRef.current.set(closeShift, -0.06, 0.06);
    } else if (sessionIndex >= 6 && sessionIndex <= 9) {
      const bladeSpec = RUNTIME_BLADES[sessionIndex - 6] ?? RUNTIME_BLADES[0];
      const bx = bladeSpec?.xOffset ?? 0;
      desiredCamRef.current.set(
        isMobile ? bx * 0.35 + 1.85 : bx + 1.48,
        1.08,
        2.24 + mobileZoom * 0.8
      );
      desiredLookRef.current.set(isMobile ? bx * 0.2 : bx + bladeShift, 0.24, isMobile ? 0.08 : 0.22);
    } else if (sessionIndex === 10) {
      desiredCamRef.current.set(2.42, 1.66, 2.54 + mobileZoom * 0.8);
      desiredLookRef.current.set(closeShift, 0.38, 0);
    } else if (sessionIndex === 11) {
      desiredCamRef.current.set(2.48, 1.88, 2.64 + mobileZoom * 0.8);
      desiredLookRef.current.set(closeShift, 0.52, 0);
    } else if (sessionIndex === 12) {
      desiredCamRef.current.set(3.1, 1.56, 3.55 + mobileZoom);
      desiredLookRef.current.set(wideShift * 0.78, -0.18, 0);
    } else {
      desiredCamRef.current.set(3.1, 1.38, 3.52 + mobileZoom);
      desiredLookRef.current.set(wideShift * 0.78, -0.26, 0);
    }

    let onStageMinY = -0.94;
    let onStageMaxY = 1.96;
    let halfSpanXZ = 1.48;

    if (isMobile && camera instanceof THREE.PerspectiveCamera) {
      const canopyTopY = y7 + spatialStore.canopyLift + 0.22;
      if (manualExplode !== null && manualExplode > 0.01) {
        onStageMinY = -0.94;
        onStageMaxY = Math.max(1.96, canopyTopY);
        halfSpanXZ = 1.48;
      } else if (sessionIndex === 0) {
        onStageMinY = -0.94;
        onStageMaxY = Math.max(1.96, canopyTopY);
        halfSpanXZ = 1.48;
      } else if (sessionIndex === 1) {
        onStageMinY = -0.94;
        onStageMaxY = -0.42;
        halfSpanXZ = 1.15;
      } else if (sessionIndex === 2 || sessionIndex === 3) {
        onStageMinY = -0.94;
        onStageMaxY = y2 + 0.28;
        halfSpanXZ = 1.18;
      } else if (sessionIndex === 4) {
        onStageMinY = -0.94;
        onStageMaxY = y3 + 0.28;
        halfSpanXZ = 1.18;
      } else if (sessionIndex === 5) {
        onStageMinY = -0.94;
        onStageMaxY = y4 + 0.34;
        halfSpanXZ = 1.22;
      } else if (sessionIndex >= 6 && sessionIndex <= 9) {
        onStageMinY = -0.94;
        onStageMaxY = y5 + 0.58;
        halfSpanXZ = 1.32;
      } else if (sessionIndex === 10) {
        onStageMinY = -0.94;
        onStageMaxY = y6 + 0.38;
        halfSpanXZ = 1.24;
      } else if (sessionIndex === 11) {
        onStageMinY = -0.94;
        onStageMaxY = Math.max(canopyTopY, y7 + 0.38);
        halfSpanXZ = 1.3;
      } else {
        onStageMinY = -0.94;
        onStageMaxY = Math.max(canopyTopY, y7 + 0.38, 0.62);
        halfSpanXZ = 1.24;
      }

      stageBoxRef.current.makeEmpty();
      for (const [ref, _finalY, rawTargetY] of tierPairs) {
        const grp = ref.current;
        if (grp && grp.visible && rawTargetY <= 1.9) {
          tierBoxRef.current.setFromObject(grp);
          if (!tierBoxRef.current.isEmpty()) {
            stageBoxRef.current.union(tierBoxRef.current);
          }
        }
      }

      const cosYaw = Math.cos(spatialStore.userYaw);
      const sinYaw = Math.sin(spatialStore.userYaw);
      for (const sx of [-halfSpanXZ, halfSpanXZ]) {
        for (const sy of [onStageMinY, onStageMaxY]) {
          for (const sz of [-halfSpanXZ, halfSpanXZ]) {
            cornerVecRef.current.set(sx * cosYaw + sz * sinYaw, sy, -sx * sinYaw + sz * cosYaw);
            stageBoxRef.current.expandByPoint(cornerVecRef.current);
          }
        }
      }

      const boxMin = stageBoxRef.current.min;
      const boxMax = stageBoxRef.current.max;
      desiredLookRef.current.y = (boxMin.y + boxMax.y) * 0.5;

      const stageTop = spatialStore.mobileStageTopPx;
      const stageBottom = Math.max(stageTop + 80, spatialStore.mobileStageBottomPx);
      const stageHeight = stageBottom - stageTop;
      const stageWidth = Math.max(160, size.width - 24);
      const stageCenterY = (stageTop + stageBottom) * 0.5;

      dirVecRef.current.subVectors(desiredCamRef.current, desiredLookRef.current);
      const baseDist = Math.max(0.5, dirVecRef.current.length());
      dirVecRef.current.divideScalar(baseDist);

      forwardVecRef.current.copy(dirVecRef.current).negate();
      rightVecRef.current.crossVectors(forwardVecRef.current, WORLD_UP).normalize();
      upVecRef.current.crossVectors(rightVecRef.current, forwardVecRef.current).normalize();

      const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const tanHalfH = tanHalfV * aspect;
      const padding = 1.18;
      const maxNdcHalfX = Math.max(0.12, (stageWidth / Math.max(1, size.width)) / padding);
      const maxNdcHalfY = Math.max(0.12, (stageHeight / Math.max(1, size.height)) / padding);

      let requiredDist = baseDist;
      for (const wx of [boxMin.x, boxMax.x]) {
        for (const wy of [boxMin.y, boxMax.y]) {
          for (const wz of [boxMin.z, boxMax.z]) {
            relVecRef.current.set(
              wx - desiredLookRef.current.x,
              wy - desiredLookRef.current.y,
              wz - desiredLookRef.current.z
            );
            const alongDir = relVecRef.current.dot(dirVecRef.current);
            const rx = Math.abs(relVecRef.current.dot(rightVecRef.current));
            const ry = Math.abs(relVecRef.current.dot(upVecRef.current));
            const reqX = alongDir + rx / (tanHalfH * maxNdcHalfX);
            const reqY = alongDir + ry / (tanHalfV * maxNdcHalfY);
            if (reqX > requiredDist) requiredDist = reqX;
            if (reqY > requiredDist) requiredDist = reqY;
          }
        }
      }

      desiredCamRef.current
        .copy(desiredLookRef.current)
        .addScaledVector(dirVecRef.current, requiredDist);

      const targetViewOffsetY = size.height * 0.5 - stageCenterY;
      if (!hasViewOffsetRef.current) {
        smoothedViewOffsetYRef.current = targetViewOffsetY;
      } else {
        smoothedViewOffsetYRef.current = trackLerp(
          smoothedViewOffsetYRef.current,
          targetViewOffsetY,
          alpha,
          0.15
        );
      }

      const needsProjectionUpdate =
        !hasViewOffsetRef.current ||
        Math.abs(appliedViewOffsetYRef.current - smoothedViewOffsetYRef.current) > 0.15 ||
        appliedViewWidthRef.current !== size.width ||
        appliedViewHeightRef.current !== size.height;

      if (needsProjectionUpdate) {
        camera.setViewOffset(
          size.width,
          size.height,
          0,
          smoothedViewOffsetYRef.current,
          size.width,
          size.height
        );
        camera.updateProjectionMatrix();
        appliedViewOffsetYRef.current = smoothedViewOffsetYRef.current;
        appliedViewWidthRef.current = size.width;
        appliedViewHeightRef.current = size.height;
        hasViewOffsetRef.current = true;
      }
    } else if (camera instanceof THREE.PerspectiveCamera && hasViewOffsetRef.current) {
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
      hasViewOffsetRef.current = false;
      appliedViewOffsetYRef.current = Number.NaN;
      smoothedViewOffsetYRef.current = 0;
    }

    camera.position.x = trackLerp(camera.position.x, desiredCamRef.current.x, alpha);
    camera.position.y = trackLerp(camera.position.y, desiredCamRef.current.y, alpha);
    camera.position.z = trackLerp(camera.position.z, desiredCamRef.current.z, alpha);

    smoothedLookRef.current.x = trackLerp(smoothedLookRef.current.x, desiredLookRef.current.x, alpha);
    smoothedLookRef.current.y = trackLerp(smoothedLookRef.current.y, desiredLookRef.current.y, alpha);
    smoothedLookRef.current.z = trackLerp(smoothedLookRef.current.z, desiredLookRef.current.z, alpha);
    camera.lookAt(smoothedLookRef.current);
    camera.updateMatrixWorld();

    if (stackRootRef.current) {
      stackRootRef.current.updateMatrixWorld(true);
    }

    const projectToScreen = (worldX: number, worldY: number, worldZ: number): [number, number] => {
      projVecRef.current.set(worldX, worldY, worldZ);
      if (stackRootRef.current) {
        projVecRef.current.applyMatrix4(stackRootRef.current.matrixWorld);
      }
      projVecRef.current.project(camera);
      const sx = (projVecRef.current.x * 0.5 + 0.5) * size.width;
      const sy = (-projVecRef.current.y * 0.5 + 0.5) * size.height;
      return [sx, sy];
    };

    if (isMobile) {
      let minX = Number.POSITIVE_INFINITY;
      let maxX = Number.NEGATIVE_INFINITY;
      let minY = Number.POSITIVE_INFINITY;
      let maxY = Number.NEGATIVE_INFINITY;

      const boxMin = stageBoxRef.current.min;
      const boxMax = stageBoxRef.current.max;
      for (const wx of [boxMin.x, boxMax.x]) {
        for (const wy of [boxMin.y, boxMax.y]) {
          for (const wz of [boxMin.z, boxMax.z]) {
            projVecRef.current.set(wx, wy, wz).project(camera);
            const px = (projVecRef.current.x * 0.5 + 0.5) * size.width;
            const py = (-projVecRef.current.y * 0.5 + 0.5) * size.height;
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }
      }

      const bounds = {
        minX: Math.round(minX),
        maxX: Math.round(maxX),
        minY: Math.round(minY),
        maxY: Math.round(maxY)
      };
      spatialStore.mobileBoundsPx = bounds;

      const el = stageContainerRef.current;
      if (el) {
        el.dataset.stageMinX = String(bounds.minX);
        el.dataset.stageMaxX = String(bounds.maxX);
        el.dataset.stageMinY = String(bounds.minY);
        el.dataset.stageMaxY = String(bounds.maxY);
        el.dataset.viewOffsetY = String(Math.round(smoothedViewOffsetYRef.current));
        el.dataset.stageSession = String(sessionIndex + 1).padStart(2, '0');
      }
    } else if (spatialStore.mobileBoundsPx !== null) {
      spatialStore.mobileBoundsPx = null;
      const el = stageContainerRef.current;
      if (el) {
        delete el.dataset.stageMinX;
        delete el.dataset.stageMaxX;
        delete el.dataset.stageMinY;
        delete el.dataset.stageMaxY;
        delete el.dataset.viewOffsetY;
        delete el.dataset.stageSession;
      }
    }

    const currentSession = SESSIONS[sessionIndex] ?? SESSIONS[0];
    const nextLeaders: LeaderAnchorData[] = [];

    const tierAnchorMap: Array<{ ref: { current: THREE.Group | null }; x: number; z: number }> = [
      { ref: t7Ref, x: 0.94, z: 0.16 },
      { ref: t6Ref, x: 0.88, z: 0.18 },
      { ref: t5Ref, x: 0.86, z: 0.2 },
      { ref: t4Ref, x: 0.86, z: 0.2 },
      { ref: t3Ref, x: 0.86, z: 0.2 },
      { ref: t2Ref, x: 0.88, z: 0.2 },
      { ref: t1Ref, x: 0.94, z: 0.2 }
    ];

    if (currentSession) {
      currentSession.leaders.forEach((leader, idx) => {
        let wx = 0.86;
        let wy = 0;
        let wz = 0.2;

        if (sessionIndex === 0) {
          const anchor = tierAnchorMap[idx];
          wx = anchor?.x ?? 0.9;
          wy = (anchor?.ref.current?.position.y ?? 0) + 0.04;
          wz = anchor?.z ?? 0.2;
        } else if (sessionIndex === 1) {
          const base = t1Ref.current?.position.y ?? HOME_Y.t1;
          wx = idx === 0 ? 0.92 : 0.42;
          wy = base + (idx === 0 ? 0.05 : 0.0);
          wz = idx === 0 ? 0.25 : 0.48;
        } else if (sessionIndex === 2) {
          const base = t2Ref.current?.position.y ?? HOME_Y.t2;
          wx = idx === 0 ? 0.65 : 0.86;
          wy = base + (idx === 0 ? 0.08 + spatialStore.vaultLift * 0.085 : -0.08);
          wz = idx === 0 ? 0.45 : 0.58;
        } else if (sessionIndex === 3) {
          const base = t2Ref.current?.position.y ?? HOME_Y.t2;
          const qPts: Array<[number, number]> = [
            [0.44, -0.25],
            [0.44, 0.25],
            [-0.44, -0.25],
            [-0.44, 0.25]
          ];
          const pt = qPts[idx] ?? [0.44, 0.25];
          wx = pt[0] + Math.sign(pt[0]) * spatialStore.quadrantSplit * 0.055;
          wy = base + 0.13 + spatialStore.quadrantSplit * 0.078;
          wz = pt[1] + Math.sign(pt[1]) * spatialStore.quadrantSplit * 0.04;
        } else if (sessionIndex === 4) {
          const base = t3Ref.current?.position.y ?? HOME_Y.t3;
          wx = idx === 0 ? 0.46 : 0.8;
          wy = base + (idx === 0 ? 0.03 : 0.05);
          wz = idx === 0 ? 0.05 : 0.26;
        } else if (sessionIndex === 5) {
          const base = t4Ref.current?.position.y ?? HOME_Y.t4;
          wx = idx === 0 ? 0.44 : 0.74;
          wy = base + (idx === 0 ? 0.06 : 0.06 + spatialStore.finLift * 0.075);
          wz = idx === 0 ? 0.05 : 0.35;
        } else if (sessionIndex >= 6 && sessionIndex <= 9) {
          const bladeSpec = RUNTIME_BLADES[sessionIndex - 6] ?? RUNTIME_BLADES[0];
          const bx = bladeSpec?.xOffset ?? 0;
          const base = t5Ref.current?.position.y ?? HOME_Y.t5;
          const td = spatialStore.bladeTeardown;
          const subOffsets = [0.094 + td * 0.37, 0.044 + td * 0.23, 0.022 + td * 0.1, 0.0];
          wx = bx + 0.15;
          wy = base + (subOffsets[idx] ?? 0);
          wz = td * 0.3 + 0.24;
        } else if (sessionIndex === 10) {
          const base = t6Ref.current?.position.y ?? HOME_Y.t6;
          const fan = spatialStore.slabFan;
          const slabX = [-0.46 - fan * 0.14, 0, 0.46 + fan * 0.14];
          const slabY = [0.042 + fan * 0.035, 0.042 + fan * 0.1, 0.042 + fan * 0.165];
          wx = (slabX[idx] ?? 0) + 0.14;
          wy = base + (slabY[idx] ?? 0.05);
          wz = 0.26;
        } else if (sessionIndex === 11) {
          const base = t7Ref.current?.position.y ?? HOME_Y.t7;
          wx = idx === 0 ? 0.58 : 0.14;
          wy = base + (idx === 0 ? 0.04 : 0.06);
          wz = idx === 0 ? 0.34 : 0.06;
        } else if (sessionIndex === 12) {
          const base = t7Ref.current?.position.y ?? HOME_Y.t7;
          wx = idx === 0 ? 0.92 : 0.48;
          wy = base + (idx === 0 ? 0.28 : 0.3);
          wz = idx === 0 ? 0.42 : 0.18;
        } else {
          const base = t7Ref.current?.position.y ?? HOME_Y.t7;
          wx = 0.86;
          wy = base + 0.14;
          wz = 0.56;
        }

        const [sx, sy] = projectToScreen(wx, wy, wz);
        nextLeaders.push({
          id: leader.id,
          code: leader.code,
          label: leader.label,
          detail: leader.detail,
          side: 'right',
          screenX: sx,
          screenY: sy,
          visible: true,
          active: Boolean(leader.highlight)
        });
      });
    }

    spatialStore.leaders = nextLeaders;
    spatialStore.notifyLeaders();

    if (moving) {
      invalidate();
    }
  });

  return (
    <>
      <color attach="background" args={['#0A0B0E']} />
      <fog attach="fog" args={['#0A0B0E', 14, 34]} />

      <directionalLight position={[-5, 7, 5]} intensity={2.45} color="#fff6eb" />
      <directionalLight position={[5.5, 3.2, 2.5]} intensity={0.85} color="#cbd5e1" />
      <directionalLight position={[2.2, 3.5, -5.5]} intensity={1.25} color="#ffdfb8" />

      <mesh position={[0, -0.88, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial
          map={floorTileMap}
          alphaMap={floorAlphaMap}
          transparent
          depthWrite={false}
          roughness={0.86}
          metalness={0.12}
          envMap={studio.envTexture}
          envMapIntensity={0.2}
        />
      </mesh>

      <mesh position={[0, -0.876, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.5, 2.7]} />
        <meshBasicMaterial map={floorShadowMap} transparent depthWrite={false} />
      </mesh>

      <group ref={stackRootRef}>
        <group ref={t1Ref}>
          <Tier1EdgeMeshChassis materials={materials} />
        </group>
        <group ref={t2Ref}>
          <Tier2PolyglotPersistence materials={materials} />
        </group>
        <group ref={t3Ref}>
          <Tier3BrokerMessagingBus materials={materials} />
        </group>
        <group ref={t4Ref}>
          <Tier4StreamIngestionRotor materials={materials} />
        </group>
        <group ref={t5Ref}>
          <Tier5PolyglotComputeBay materials={materials} onSelectBlade={onSelectBladeSession} />
        </group>
        <group ref={t6Ref}>
          <Tier6HybridGroundingMatrix materials={materials} />
        </group>
        <group ref={t7Ref}>
          <Tier7ControlPlaneCanopy materials={materials} />
        </group>
      </group>
    </>
  );
}

export function ArchitectureStackScene({
  isDocumentVisible,
  onSelectBladeSession
}: StackSceneProps) {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    draggingYaw: boolean;
  } | null>(null);

  const rootTarget =
    typeof document !== 'undefined' ? (document.getElementById('root') ?? undefined) : undefined;

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 768) {
      return;
    }
    spatialStore.onCanvasInteract();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      draggingYaw: false
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || window.innerWidth >= 768) {
      return;
    }
    const totalDx = Math.abs(event.clientX - drag.startX);
    const totalDy = Math.abs(event.clientY - drag.startY);
    if (!drag.draggingYaw && totalDx > 6 && totalDx > totalDy) {
      drag.draggingYaw = true;
    }
    if (drag.draggingYaw) {
      const dx = event.clientX - drag.lastX;
      drag.lastX = event.clientX;
      spatialStore.targetYaw += dx * 0.008;
      spatialStore.requestRender();
    }
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current && dragRef.current.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  };

  const isWebDriver = typeof navigator !== 'undefined' && navigator.webdriver === true;
  const forceAa =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('aa') === '1';

  return (
    <div
      ref={stageContainerRef}
      data-stage-canvas
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="fixed inset-0 z-0 h-dvh w-full touch-pan-y"
    >
      <Canvas
        dpr={1}
        shadows={false}
        frameloop={isDocumentVisible ? 'demand' : 'never'}
        camera={{ fov: 32, position: [4.35, 2.35, 5.15], near: 0.1, far: 44 }}
        gl={{
          antialias: !isWebDriver || forceAa,
          powerPreference: 'low-power',
          preserveDrawingBuffer: isWebDriver,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.98
        }}
        eventSource={rootTarget}
        eventPrefix="client"
      >
        <StackRigAndAssembly
          onSelectBladeSession={onSelectBladeSession}
          stageContainerRef={stageContainerRef}
        />
      </Canvas>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_75%_at_50%_50%,transparent_48%,rgba(10,11,14,0.32)_100%)]"
      />
    </div>
  );
}
