import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import * as THREE from 'three';
import { SESSIONS } from '../data/showcaseData';
import {
  resolveSessionFromProgress,
  SESSION_PROGRESS_STOPS,
  spatialStore
} from '../store/spatialStore';
import type { LeaderAnchorData } from '../types/LeaderAnchorData';
import type { StackSceneProps } from '../types/StackSceneProps';
import { buildStudioEnvironment } from './core/buildStudioEnvironment';
import { createMaterialSet } from './core/materials';
import { FactoryCoreJunctions } from './factory/FactoryCoreJunctions';
import { FactoryEastWing } from './factory/FactoryEastWing';
import { FactoryGantryFrame } from './factory/FactoryGantryFrame';
import { FactoryWestWing } from './factory/FactoryWestWing';
import { ChandelierLowerLayers } from './layers/ChandelierLowerLayers';
import { ChandelierMidLayers } from './layers/ChandelierMidLayers';
import { ChandelierUpperLayers } from './layers/ChandelierUpperLayers';

const HOME_LAYER_Y: number[] = [
  1.76,
  1.58,
  1.45,
  1.1,
  1.08,
  0.76,
  0.42,
  0.08,
  -0.26,
  -0.26,
  -0.6,
  -0.92,
  -1.24,
  -1.42,
  -1.52,
  -1.68
];

const RAW_CAMERA_WAYPOINTS: Array<[number, number, number]> = [
  [6.0, 4.1, 11.8],
  [1.35, 2.35, 4.95],
  [5.45, 1.68, 3.45],
  [5.85, 1.05, -2.55],
  [4.15, 1.38, 4.75],
  [-5.55, 1.28, 3.55],
  [-5.75, 0.68, -2.65],
  [-3.95, 0.85, -5.25],
  [2.55, 0.68, 4.65],
  [5.15, 0.05, -4.35],
  [-1.25, -0.1, 3.95],
  [-4.65, -0.1, 4.25],
  [4.45, -0.42, 3.35],
  [-4.35, -0.42, 3.15],
  [1.55, -0.82, 4.35],
  [-6.2, 4.2, 11.4]
];

const LOOK_TARGETS: Array<[number, number, number]> = [
  [0.0, -0.05, 0.0],
  [0.0, 1.55, 1.55],
  [2.75, 0.72, 0.85],
  [2.85, 0.3, -1.0],
  [2.05, 0.45, 2.2],
  [-2.85, 0.55, 0.9],
  [-2.85, -0.05, -1.0],
  [-1.9, 0.05, -2.5],
  [0.65, -0.04, 1.25],
  [2.5, -0.58, -1.95],
  [-0.2, -0.82, 0.75],
  [-2.15, -0.65, 1.85],
  [1.95, -1.12, 1.1],
  [-1.85, -1.08, 0.9],
  [0.0, -1.42, 0.45],
  [0.0, -0.08, 0.0]
];

const CAMERA_WAYPOINTS: Array<[number, number, number]> = RAW_CAMERA_WAYPOINTS.map(
  ([cx, cy, cz], idx) => {
    if (idx === 0 || idx === RAW_CAMERA_WAYPOINTS.length - 1) {
      return [cx, cy, cz];
    }
    const [lx, ly, lz] = LOOK_TARGETS[idx] ?? [0, 0, 0];
    const scale = 1.24;
    return [
      Number((lx + (cx - lx) * scale).toFixed(3)),
      Number((ly + (cy - ly) * scale).toFixed(3)),
      Number((lz + (cz - lz) * scale).toFixed(3))
    ];
  }
);

const ZONE_BASE_POSITIONS: Array<[number, number, number] | null> = [
  null,
  [0, 1.55, 1.9],
  [3.0, 0.65, 0.9],
  [3.1, 0.25, -1.05],
  [2.15, 0.45, 2.35],
  [-3.05, 0.35, 0.95],
  [-3.1, -0.15, -1.05],
  [-1.95, -0.35, -2.65],
  [1.05, -0.14, 1.98],
  [2.65, -0.85, -2.05],
  [0, -0.92, 0],
  [-2.25, -0.92, 1.95],
  [2.05, -1.28, 1.15],
  [-1.95, -1.28, 0.95],
  [0, -1.48, 0],
  null
];

const OVERVIEW_ANCHOR_POSITIONS: Array<[number, number, number]> = [
  [0.0, 1.72, 0.6],
  [3.05, 0.55, -0.95],
  [-3.0, 0.65, 0.95],
  [-1.95, 0.3, -2.55],
  [1.05, 0.05, 1.9],
  [-2.2, -0.65, 1.95],
  [0.0, -1.45, 0.95]
];

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function mapProgressToSplineT(progress: number): number {
  const count = SESSION_PROGRESS_STOPS.length;
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped <= (SESSION_PROGRESS_STOPS[0] ?? 0)) {
    return 0;
  }
  const lastStop = SESSION_PROGRESS_STOPS[count - 1] ?? 0.98;
  if (clamped >= lastStop) {
    return 1;
  }
  for (let i = 0; i < count - 1; i += 1) {
    const s0 = SESSION_PROGRESS_STOPS[i] ?? 0;
    const s1 = SESSION_PROGRESS_STOPS[i + 1] ?? 1;
    if (clamped >= s0 && clamped <= s1) {
      const local = (clamped - s0) / Math.max(1e-5, s1 - s0);
      return (i + local) / (count - 1);
    }
  }
  return 1;
}

function FactoryRigAndTour({
  stageContainerRef
}: {
  stageContainerRef: RefObject<HTMLDivElement | null>;
}) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const layerRefs = useRef<Array<THREE.Group | null>>(Array.from({ length: 16 }, () => null));
  const zoneRefs = useRef<Array<THREE.Group | null>>(Array.from({ length: 16 }, () => null));
  const zoneLightRef = useRef<THREE.PointLight | null>(null);

  const smoothedProgressRef = useRef(0);
  const smoothedLookRef = useRef(new THREE.Vector3(0, -0.05, 0));
  const desiredCamRef = useRef(new THREE.Vector3(6.0, 4.1, 11.8));
  const desiredLookRef = useRef(new THREE.Vector3(0, -0.05, 0));
  const appliedMaskRef = useRef('');
  const projVecRef = useRef(new THREE.Vector3());
  const dirVecRef = useRef(new THREE.Vector3());
  const forwardVecRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());
  const upVecRef = useRef(new THREE.Vector3());
  const relVecRef = useRef(new THREE.Vector3());
  const stageBoxRef = useRef(new THREE.Box3());
  const partBoxRef = useRef(new THREE.Box3());

  const smoothedViewOffsetXRef = useRef(0);
  const smoothedViewOffsetYRef = useRef(0);
  const appliedViewOffsetXRef = useRef(Number.NaN);
  const appliedViewOffsetYRef = useRef(Number.NaN);
  const appliedViewWidthRef = useRef(0);
  const appliedViewHeightRef = useRef(0);
  const hasViewOffsetRef = useRef(false);

  const studio = useMemo(() => buildStudioEnvironment(gl), [gl]);
  const materials = useMemo(() => createMaterialSet(studio.envTexture), [studio.envTexture]);

  const camSpline = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        CAMERA_WAYPOINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        false,
        'centripetal',
        0.45
      ),
    []
  );
  const lookSpline = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        LOOK_TARGETS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        false,
        'centripetal',
        0.45
      ),
    []
  );

  useLayoutEffect(() => {
    for (let i = 0; i < HOME_LAYER_Y.length; i += 1) {
      const grp = layerRefs.current[i];
      if (grp) {
        grp.position.set(0, HOME_LAYER_Y[i] ?? 0, 0);
      }
    }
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
      studio.dispose();
    };
  }, [invalidate, materials, scene, studio]);

  useEffect(() => {
    invalidate();
  }, [size.width, size.height, invalidate]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = spatialStore.reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
    let moving = false;

    const trackLerp = (current: number, target: number, factor: number, epsilon = 0.002): number => {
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

    const sessionIndex = resolveSessionFromProgress(smoothedProgressRef.current);
    const explode = spatialStore.manualExplode !== null ? spatialStore.manualExplode : 0;
    const xray = spatialStore.xrayMode;

    const xrayShellMaterials = [
      materials.goldOuterShell,
      materials.goldRibShell,
      materials.silverOuterShell,
      materials.factoryOuterShell
    ];
    const targetOpacity = xray ? 0.22 : 1.0;
    for (const mat of xrayShellMaterials) {
      if (mat.transparent !== xray) {
        mat.transparent = xray;
        mat.depthWrite = !xray;
        mat.needsUpdate = true;
        moving = true;
      }
      mat.opacity = trackLerp(mat.opacity, targetOpacity, alpha);
    }

    const isMobile = size.width < 768;
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isMobile ? 40 : 34;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
        moving = true;
      }
    }

    const splitOffset = sessionIndex === 0 || sessionIndex === 15 ? 0 : 0.12;
    const explodeSpacing = 0.11;
    for (let i = 0; i < HOME_LAYER_Y.length; i += 1) {
      const grp = layerRefs.current[i];
      if (!grp) {
        continue;
      }
      const baseY = HOME_LAYER_Y[i] ?? 0;
      let targetY = baseY;
      if (explode > 0.01) {
        targetY += (7.5 - i) * explodeSpacing * explode;
      } else if (splitOffset > 0) {
        if (i < sessionIndex) {
          targetY += splitOffset;
        } else if (i > sessionIndex) {
          targetY -= splitOffset;
        }
      }
      grp.position.y = trackLerp(grp.position.y, targetY, alpha);
    }

    for (let i = 0; i < ZONE_BASE_POSITIONS.length; i += 1) {
      const grp = zoneRefs.current[i];
      const base = ZONE_BASE_POSITIONS[i];
      if (!grp || !base) {
        continue;
      }
      const radialBoost = 1 + 0.24 * explode;
      const activeLift = sessionIndex === i && sessionIndex > 0 && sessionIndex < 15 ? 0.06 : 0;
      grp.position.x = trackLerp(grp.position.x, base[0] * radialBoost, alpha);
      grp.position.y = trackLerp(grp.position.y, base[1] + activeLift, alpha);
      grp.position.z = trackLerp(grp.position.z, base[2] * radialBoost, alpha);
    }

    const targetYaw = isMobile ? spatialStore.targetYaw : 0;
    spatialStore.userYaw = trackLerp(spatialStore.userYaw, targetYaw, alpha);
    if (rootGroupRef.current) {
      rootGroupRef.current.rotation.y = spatialStore.userYaw;
      rootGroupRef.current.updateMatrixWorld(true);
    }

    const splineT = mapProgressToSplineT(smoothedProgressRef.current);
    camSpline.getPoint(splineT, desiredCamRef.current);
    lookSpline.getPoint(splineT, desiredLookRef.current);

    if (explode > 0.01) {
      dirVecRef.current.subVectors(desiredCamRef.current, desiredLookRef.current);
      desiredCamRef.current.copy(desiredLookRef.current).addScaledVector(dirVecRef.current, 1 + 0.28 * explode);
    }

    if (zoneLightRef.current) {
      zoneLightRef.current.position.set(
        desiredLookRef.current.x,
        desiredLookRef.current.y + 0.9,
        desiredLookRef.current.z + 0.45
      );
    }

    const aspect = size.width / Math.max(1, size.height);

    if (isMobile && camera instanceof THREE.PerspectiveCamera) {
      stageBoxRef.current.makeEmpty();
      const focusZone =
        sessionIndex > 0 && sessionIndex < 15 ? zoneRefs.current[sessionIndex] : null;

      if (focusZone) {
        partBoxRef.current.setFromObject(focusZone);
        if (!partBoxRef.current.isEmpty()) {
          stageBoxRef.current.union(partBoxRef.current);
        }
        const coreLayer = layerRefs.current[sessionIndex];
        if (coreLayer && (sessionIndex === 8 || sessionIndex === 10 || sessionIndex === 14)) {
          partBoxRef.current.setFromObject(coreLayer);
          if (!partBoxRef.current.isEmpty()) {
            stageBoxRef.current.union(partBoxRef.current);
          }
        }
        if (!stageBoxRef.current.isEmpty()) {
          stageBoxRef.current.expandByScalar(0.35);
        }
      } else if (rootGroupRef.current) {
        stageBoxRef.current.setFromObject(rootGroupRef.current);
      }

      if (stageBoxRef.current.isEmpty()) {
        stageBoxRef.current.set(
          new THREE.Vector3(-3.8, -2.0, -3.4),
          new THREE.Vector3(3.8, 2.2, 3.4)
        );
      }

      const boxMin = stageBoxRef.current.min;
      const boxMax = stageBoxRef.current.max;
      desiredLookRef.current.set(
        (boxMin.x + boxMax.x) * 0.5,
        (boxMin.y + boxMax.y) * 0.5,
        (boxMin.z + boxMax.z) * 0.5
      );

      const stageTop = spatialStore.mobileStageTopPx;
      const stageBottom = Math.max(stageTop + 80, spatialStore.mobileStageBottomPx);
      const stageHeight = stageBottom - stageTop;
      const stageWidth = Math.max(160, size.width - 24);
      const stageCenterY = (stageTop + stageBottom) * 0.5;

      dirVecRef.current.subVectors(desiredCamRef.current, desiredLookRef.current);
      const baseDist = Math.max(1.2, dirVecRef.current.length());
      dirVecRef.current.divideScalar(baseDist);

      forwardVecRef.current.copy(dirVecRef.current).negate();
      rightVecRef.current.crossVectors(forwardVecRef.current, WORLD_UP).normalize();
      upVecRef.current.crossVectors(rightVecRef.current, forwardVecRef.current).normalize();

      const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const tanHalfH = tanHalfV * aspect;
      const padding = 1.42;
      const maxNdcHalfX = Math.max(0.14, stageWidth / Math.max(1, size.width) / padding);
      const maxNdcHalfY = Math.max(0.14, stageHeight / Math.max(1, size.height) / padding);

      let requiredDist = 1.6;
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
        smoothedViewOffsetXRef.current = 0;
        smoothedViewOffsetYRef.current = targetViewOffsetY;
      } else {
        smoothedViewOffsetXRef.current = trackLerp(smoothedViewOffsetXRef.current, 0, alpha, 0.15);
        smoothedViewOffsetYRef.current = trackLerp(
          smoothedViewOffsetYRef.current,
          targetViewOffsetY,
          alpha,
          0.15
        );
      }

      const needsProjectionUpdate =
        !hasViewOffsetRef.current ||
        Math.abs(appliedViewOffsetXRef.current - smoothedViewOffsetXRef.current) > 0.15 ||
        Math.abs(appliedViewOffsetYRef.current - smoothedViewOffsetYRef.current) > 0.15 ||
        appliedViewWidthRef.current !== size.width ||
        appliedViewHeightRef.current !== size.height;

      if (needsProjectionUpdate) {
        camera.setViewOffset(
          size.width,
          size.height,
          smoothedViewOffsetXRef.current,
          smoothedViewOffsetYRef.current,
          size.width,
          size.height
        );
        camera.updateProjectionMatrix();
        appliedViewOffsetXRef.current = smoothedViewOffsetXRef.current;
        appliedViewOffsetYRef.current = smoothedViewOffsetYRef.current;
        appliedViewWidthRef.current = size.width;
        appliedViewHeightRef.current = size.height;
        hasViewOffsetRef.current = true;
      }
    } else if (camera instanceof THREE.PerspectiveCamera) {
      const desktopOffsetX = -Math.round(size.width * 0.22);
      smoothedViewOffsetXRef.current = desktopOffsetX;
      smoothedViewOffsetYRef.current = 0;

      const needsProjectionUpdate =
        !hasViewOffsetRef.current ||
        Math.abs(appliedViewOffsetXRef.current - desktopOffsetX) > 0.5 ||
        Math.abs(appliedViewOffsetYRef.current) > 0.5 ||
        appliedViewWidthRef.current !== size.width ||
        appliedViewHeightRef.current !== size.height;

      if (needsProjectionUpdate) {
        camera.setViewOffset(size.width, size.height, desktopOffsetX, 0, size.width, size.height);
        camera.updateProjectionMatrix();
        appliedViewOffsetXRef.current = desktopOffsetX;
        appliedViewOffsetYRef.current = 0;
        appliedViewWidthRef.current = size.width;
        appliedViewHeightRef.current = size.height;
        hasViewOffsetRef.current = true;
      }
    }

    camera.position.x = trackLerp(camera.position.x, desiredCamRef.current.x, alpha);
    camera.position.y = trackLerp(camera.position.y, desiredCamRef.current.y, alpha);
    camera.position.z = trackLerp(camera.position.z, desiredCamRef.current.z, alpha);

    smoothedLookRef.current.x = trackLerp(smoothedLookRef.current.x, desiredLookRef.current.x, alpha);
    smoothedLookRef.current.y = trackLerp(smoothedLookRef.current.y, desiredLookRef.current.y, alpha);
    smoothedLookRef.current.z = trackLerp(smoothedLookRef.current.z, desiredLookRef.current.z, alpha);
    camera.lookAt(smoothedLookRef.current);
    camera.updateMatrixWorld();

    if (rootGroupRef.current) {
      rootGroupRef.current.updateMatrixWorld(true);
    }

    const projectToScreen = (worldX: number, worldY: number, worldZ: number): [number, number] => {
      projVecRef.current.set(worldX, worldY, worldZ);
      if (rootGroupRef.current) {
        projVecRef.current.applyMatrix4(rootGroupRef.current.matrixWorld);
      }
      projVecRef.current.project(camera);
      const sx = (projVecRef.current.x * 0.5 + 0.5) * size.width;
      const sy = (-projVecRef.current.y * 0.5 + 0.5) * size.height;
      return [sx, sy];
    };

    const el = stageContainerRef.current;
    if (el) {
      el.dataset.stageSession = String(sessionIndex + 1).padStart(2, '0');
      el.dataset.camPos = `${camera.position.x.toFixed(2)},${camera.position.y.toFixed(2)},${camera.position.z.toFixed(2)}`;
      el.dataset.camLook = `${smoothedLookRef.current.x.toFixed(2)},${smoothedLookRef.current.y.toFixed(2)},${smoothedLookRef.current.z.toFixed(2)}`;
    }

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

      const clipTop = Math.max(0, spatialStore.mobileStageTopPx);
      const clipBottom = Math.min(size.height, Math.max(clipTop + 60, spatialStore.mobileStageBottomPx));

      const bounds = {
        minX: Math.round(minX),
        maxX: Math.round(maxX),
        minY: Math.max(clipTop, Math.round(minY)),
        maxY: Math.min(clipBottom, Math.round(maxY))
      };
      spatialStore.mobileBoundsPx = bounds;

      if (el) {
        el.dataset.stageMinX = String(bounds.minX);
        el.dataset.stageMaxX = String(bounds.maxX);
        el.dataset.stageMinY = String(bounds.minY);
        el.dataset.stageMaxY = String(bounds.maxY);
        el.dataset.viewOffsetY = String(Math.round(smoothedViewOffsetYRef.current));
        const feather = Math.min(28, Math.max(12, Math.floor((clipBottom - clipTop) * 0.16)));
        const maskValue = `linear-gradient(to bottom, transparent 0px, transparent ${clipTop}px, black ${clipTop + feather}px, black ${clipBottom - feather}px, transparent ${clipBottom}px, transparent 100%)`;
        if (appliedMaskRef.current !== maskValue) {
          el.style.maskImage = maskValue;
          el.style.setProperty('-webkit-mask-image', maskValue);
          appliedMaskRef.current = maskValue;
        }
      }
    } else {
      if (spatialStore.mobileBoundsPx !== null) {
        spatialStore.mobileBoundsPx = null;
        if (el) {
          delete el.dataset.stageMinX;
          delete el.dataset.stageMaxX;
          delete el.dataset.stageMinY;
          delete el.dataset.stageMaxY;
          delete el.dataset.viewOffsetY;
        }
      }
      if (el && appliedMaskRef.current !== 'none') {
        el.style.maskImage = 'none';
        el.style.setProperty('-webkit-mask-image', 'none');
        appliedMaskRef.current = 'none';
      }
    }

    const currentSession = SESSIONS[sessionIndex] ?? SESSIONS[0];
    const nextLeaders: LeaderAnchorData[] = [];
    if (currentSession) {
      const lookBase = LOOK_TARGETS[sessionIndex] ?? [0, 0, 0];
      currentSession.leaders.forEach((leader, idx) => {
        let ax = lookBase[0];
        let ay = lookBase[1];
        let az = lookBase[2];

        if (sessionIndex === 0) {
          const anchor = OVERVIEW_ANCHOR_POSITIONS[idx] ?? [0, 0, 0];
          ax = anchor[0];
          ay = anchor[1];
          az = anchor[2];
        } else {
          const spreadY = (0.5 - idx / Math.max(1, currentSession.leaders.length - 1)) * 0.28;
          ay += spreadY;
        }

        const [sx, sy] = projectToScreen(ax, ay, az);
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

    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, true);

    if (isMobile) {
      const clipTop = Math.max(0, spatialStore.mobileStageTopPx);
      const clipBottom = Math.min(
        size.height,
        Math.max(clipTop + 60, spatialStore.mobileStageBottomPx)
      );
      const scissorY = Math.max(0, size.height - clipBottom);
      const scissorH = Math.max(1, clipBottom - clipTop);
      gl.setScissorTest(true);
      gl.setScissor(0, scissorY, size.width, scissorH);
      gl.render(scene, camera);
      gl.setScissorTest(false);
    } else {
      gl.render(scene, camera);
    }

    if (moving) {
      invalidate();
    }
  }, 1);

  return (
    <>
      <directionalLight position={[-6.5, 8.2, 6.4]} intensity={2.6} color="#fff7e8" />
      <directionalLight position={[6.8, 3.4, 3.8]} intensity={1.25} color="#dbe4f3" />
      <directionalLight position={[2.8, 3.6, -6.5]} intensity={1.55} color="#ffe3b5" />
      <directionalLight position={[-3.2, -4.5, 3.2]} intensity={0.55} color="#c4b5fd" />
      <pointLight ref={zoneLightRef} color="#a78bfa" intensity={2.6} distance={6.5} decay={2} />

      <group ref={rootGroupRef}>
        <ChandelierUpperLayers materials={materials} layerRefs={layerRefs} />
        <ChandelierMidLayers materials={materials} layerRefs={layerRefs} />
        <ChandelierLowerLayers materials={materials} layerRefs={layerRefs} />
        <FactoryGantryFrame materials={materials} zoneRefs={zoneRefs} />
        <FactoryEastWing materials={materials} zoneRefs={zoneRefs} />
        <FactoryWestWing materials={materials} zoneRefs={zoneRefs} />
        <FactoryCoreJunctions materials={materials} zoneRefs={zoneRefs} />
      </group>
    </>
  );
}

export function QuantumFactoryScene({ isDocumentVisible }: StackSceneProps) {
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
  const ciDpr = typeof window !== 'undefined' && window.innerWidth < 768 ? 0.5 : 0.25;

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
        dpr={isWebDriver && !forceAa ? ciDpr : 1}
        shadows={false}
        frameloop={isDocumentVisible ? 'demand' : 'never'}
        camera={{ fov: 34, position: [6.0, 4.1, 11.8], near: 0.1, far: 64 }}
        gl={{
          alpha: true,
          antialias: !isWebDriver || forceAa,
          powerPreference: 'low-power',
          preserveDrawingBuffer: isWebDriver,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
        eventSource={rootTarget}
        eventPrefix="client"
      >
        <FactoryRigAndTour stageContainerRef={stageContainerRef} />
      </Canvas>
    </div>
  );
}
