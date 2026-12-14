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
import { SLED_COUNT, SLED_HOME_Y } from './core/rackGeometry';
import { RackChassis42U } from './rack/RackChassis42U';
import { RackSledsGroup } from './rack/RackSledsGroup';

const CAMERA_WAYPOINTS: Array<[number, number, number]> = [
  [3.95, 0.48, 7.95],
  [3.42, 1.72, 4.78],
  [4.12, 1.48, 3.96],
  [3.28, 1.28, 4.86],
  [4.16, 1.04, 3.92],
  [3.32, 0.82, 4.84],
  [4.14, 0.6, 3.95],
  [3.26, 0.38, 4.88],
  [4.12, 0.16, 3.96],
  [3.3, -0.06, 4.84],
  [4.16, -0.28, 3.92],
  [3.28, -0.5, 4.86],
  [4.14, -0.72, 3.94],
  [3.32, -0.94, 4.82],
  [4.08, -1.14, 4.02],
  [-3.85, 0.36, 7.9]
];

const LOOK_TARGETS: Array<[number, number, number]> = [
  [0.0, 0.0, 0.0],
  [0.0, SLED_HOME_Y[1] ?? 1.4, 0.16],
  [0.0, SLED_HOME_Y[2] ?? 1.18, 0.18],
  [0.0, SLED_HOME_Y[3] ?? 0.97, 0.04],
  [0.0, SLED_HOME_Y[4] ?? 0.75, 0.18],
  [0.0, SLED_HOME_Y[5] ?? 0.54, 0.16],
  [0.0, SLED_HOME_Y[6] ?? 0.32, 0.02],
  [0.0, SLED_HOME_Y[7] ?? 0.11, 0.18],
  [0.0, SLED_HOME_Y[8] ?? -0.11, 0.16],
  [0.0, SLED_HOME_Y[9] ?? -0.32, 0.04],
  [0.0, SLED_HOME_Y[10] ?? -0.54, 0.18],
  [0.0, SLED_HOME_Y[11] ?? -0.75, 0.16],
  [0.0, SLED_HOME_Y[12] ?? -0.97, 0.04],
  [0.0, SLED_HOME_Y[13] ?? -1.18, 0.18],
  [0.0, SLED_HOME_Y[14] ?? -1.4, 0.08],
  [0.0, -0.02, 0.0]
];

const OVERVIEW_ANCHOR_POSITIONS: Array<[number, number, number]> = [
  [0.58, SLED_HOME_Y[0] ?? 1.61, 0.58],
  [0.58, SLED_HOME_Y[3] ?? 0.97, 0.56],
  [0.58, SLED_HOME_Y[5] ?? 0.54, 0.62],
  [0.58, SLED_HOME_Y[7] ?? 0.11, 0.56],
  [0.58, SLED_HOME_Y[8] ?? -0.11, 0.56],
  [0.58, SLED_HOME_Y[11] ?? -0.75, 0.56],
  [0.58, SLED_HOME_Y[14] ?? -1.4, 0.56]
];

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const EXPLODED_DESKTOP_CAM = new THREE.Vector3(4.95, 0.68, 9.85);
const EXPLODED_DESKTOP_LOOK = new THREE.Vector3(0.05, 0, -0.08);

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

function ServerRackRig({
  stageContainerRef
}: {
  stageContainerRef: RefObject<HTMLDivElement | null>;
}) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const leftFrameRef = useRef<THREE.Group | null>(null);
  const rightFrameRef = useRef<THREE.Group | null>(null);
  const backplaneRef = useRef<THREE.Group | null>(null);
  const crownRef = useRef<THREE.Group | null>(null);
  const plinthRef = useRef<THREE.Group | null>(null);
  const sledRefs = useRef<Array<THREE.Group | null>>(Array.from({ length: SLED_COUNT }, () => null));
  const sledCoverRefs = useRef<Array<THREE.Group | null>>(
    Array.from({ length: SLED_COUNT }, () => null)
  );
  const sledLedRefs = useRef<Array<THREE.Mesh | null>>(Array.from({ length: SLED_COUNT }, () => null));
  const sledFiberRefs = useRef<Array<THREE.Mesh | null>>(Array.from({ length: SLED_COUNT }, () => null));
  const dockLedRefs = useRef<Array<THREE.Mesh | null>>(Array.from({ length: SLED_COUNT }, () => null));
  const bayLightRef = useRef<THREE.PointLight | null>(null);

  const smoothedProgressRef = useRef(0);
  const smoothedExplodeRef = useRef(0);
  const smoothedXrayRef = useRef(0);
  const smoothedLookRef = useRef(new THREE.Vector3(0, 0, 0));
  const desiredCamRef = useRef(new THREE.Vector3(3.95, 0.48, 7.95));
  const desiredLookRef = useRef(new THREE.Vector3(0, 0, 0));
  const projVecRef = useRef(new THREE.Vector3());
  const dirVecRef = useRef(new THREE.Vector3());
  const forwardVecRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());
  const upVecRef = useRef(new THREE.Vector3());
  const relVecRef = useRef(new THREE.Vector3());
  const stageBoxRef = useRef(new THREE.Box3());

  const smoothedViewOffsetXRef = useRef(0);
  const smoothedViewOffsetYRef = useRef(0);
  const appliedViewOffsetXRef = useRef(Number.NaN);
  const appliedViewOffsetYRef = useRef(Number.NaN);
  const appliedViewWidthRef = useRef(0);
  const appliedViewHeightRef = useRef(0);
  const hasViewOffsetRef = useRef(false);
  const lastActiveBayRef = useRef(-1);
  const drawCountRef = useRef(0);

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
    for (let i = 0; i < SLED_HOME_Y.length; i += 1) {
      const sled = sledRefs.current[i];
      if (sled) {
        sled.position.set(0, SLED_HOME_Y[i] ?? 0, 0);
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
    drawCountRef.current += 1;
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
    const targetExplode = spatialStore.manualExplode !== null ? spatialStore.manualExplode : 0;
    smoothedExplodeRef.current = trackLerp(smoothedExplodeRef.current, targetExplode, alpha);
    const explode = smoothedExplodeRef.current;
    const targetXray = spatialStore.xrayMode ? 1 : 0;
    smoothedXrayRef.current = trackLerp(smoothedXrayRef.current, targetXray, alpha, 0.002);
    const xrayFactor = smoothedXrayRef.current;

    const shellSpecs: Array<[THREE.MeshStandardMaterial, number]> = [
      [materials.obsidianCover, 0.13],
      [materials.obsidianChassis, 0.15],
      [materials.obsidianPanel, 0.18],
      [materials.sledFaceplate, 0.18]
    ];
    const shellTransparent = xrayFactor > 0.004;
    const shellDepthWrite = !shellTransparent;
    for (const [mat, minOpacity] of shellSpecs) {
      if (mat.transparent !== shellTransparent || mat.depthWrite !== shellDepthWrite) {
        mat.transparent = shellTransparent;
        mat.depthWrite = shellDepthWrite;
        mat.needsUpdate = true;
        moving = true;
      }
      mat.opacity = THREE.MathUtils.lerp(1.0, minOpacity, xrayFactor);
    }

    materials.pcbBoard.emissive.set('#3b1d7a');
    materials.pcbBoard.emissiveIntensity = THREE.MathUtils.lerp(0.04, 0.62, xrayFactor);
    materials.violetIdle.emissiveIntensity = THREE.MathUtils.lerp(0.3, 1.45, xrayFactor);
    materials.violetActive.emissiveIntensity = THREE.MathUtils.lerp(1.45, 2.25, xrayFactor);
    materials.goldPin.emissive.set('#b45309');
    materials.goldPin.emissiveIntensity = THREE.MathUtils.lerp(0.0, 0.42, xrayFactor);

    if (lastActiveBayRef.current !== sessionIndex) {
      for (let i = 0; i < SLED_COUNT; i += 1) {
        const active = i === sessionIndex;
        const mat = active ? materials.violetActive : materials.violetIdle;
        const led = sledLedRefs.current[i];
        const fiber = sledFiberRefs.current[i];
        const dock = dockLedRefs.current[i];
        if (led) led.material = mat;
        if (fiber) fiber.material = mat;
        if (dock) dock.material = mat;
      }
      lastActiveBayRef.current = sessionIndex;
    }

    const isMobile = size.width < 768;
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isMobile ? 38 : 34;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
        moving = true;
      }
    }

    for (let i = 0; i < SLED_COUNT; i += 1) {
      const sled = sledRefs.current[i];
      if (!sled) continue;
      const homeY = SLED_HOME_Y[i] ?? 0;
      const explodeY = (7.5 - i) * 0.066 * explode;
      const targetY = homeY + explodeY;

      let targetZ = 0;
      if (explode > 0.01) {
        const waveZ = 0.22 + (i % 2 === 0 ? 0.5 : 0.14) + ((i % 4) * 0.05);
        targetZ = Math.min(0.72, waveZ) * explode;
      } else if (i === sessionIndex) {
        targetZ = sessionIndex === 0 || sessionIndex === 15 ? 0.24 : 0.52;
      } else if (sessionIndex === 0 && (i === 5 || i === 11)) {
        targetZ = 0.14;
      }

      sled.position.y = trackLerp(sled.position.y, targetY, alpha);
      sled.position.z = trackLerp(sled.position.z, targetZ, alpha);

      const cover = sledCoverRefs.current[i];
      if (cover) {
        cover.position.y = trackLerp(cover.position.y, 0.068 * explode, alpha);
      }
    }

    if (leftFrameRef.current) {
      leftFrameRef.current.position.x = trackLerp(leftFrameRef.current.position.x, -0.24 * explode, alpha);
    }
    if (rightFrameRef.current) {
      rightFrameRef.current.position.x = trackLerp(rightFrameRef.current.position.x, 0.24 * explode, alpha);
    }
    if (backplaneRef.current) {
      backplaneRef.current.position.z = trackLerp(
        backplaneRef.current.position.z,
        -0.62 - 0.6 * explode,
        alpha
      );
      backplaneRef.current.position.x = trackLerp(backplaneRef.current.position.x, 0.18 * explode, alpha);
    }
    if (crownRef.current) {
      crownRef.current.position.y = trackLerp(crownRef.current.position.y, 1.855 + 0.48 * explode, alpha);
    }
    if (plinthRef.current) {
      plinthRef.current.position.y = trackLerp(
        plinthRef.current.position.y,
        -1.855 - 0.48 * explode,
        alpha
      );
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

    if (!isMobile && explode > 0.01) {
      desiredCamRef.current.lerp(EXPLODED_DESKTOP_CAM, explode);
      desiredLookRef.current.lerp(EXPLODED_DESKTOP_LOOK, explode);
    }

    const activeSled = sledRefs.current[sessionIndex];
    const activeSledY = activeSled ? activeSled.position.y : (SLED_HOME_Y[sessionIndex] ?? 0);
    const activeSledZ = activeSled ? activeSled.position.z : 0;

    if (bayLightRef.current) {
      bayLightRef.current.position.set(0.45, activeSledY + 0.28, activeSledZ + 0.95);
    }

    const aspect = size.width / Math.max(1, size.height);

    if (isMobile && camera instanceof THREE.PerspectiveCamera) {
      stageBoxRef.current.makeEmpty();
      if (rootGroupRef.current) {
        stageBoxRef.current.setFromObject(rootGroupRef.current);
      }
      if (stageBoxRef.current.isEmpty()) {
        stageBoxRef.current.set(
          new THREE.Vector3(-0.8, -2.0, -0.8),
          new THREE.Vector3(0.8, 2.0, 1.1)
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

      const mobileAzimuth = 0.42 + (sessionIndex % 2 === 0 ? 0.06 : -0.04);
      dirVecRef.current.set(Math.sin(mobileAzimuth), 0.08, Math.cos(mobileAzimuth)).normalize();

      forwardVecRef.current.copy(dirVecRef.current).negate();
      rightVecRef.current.crossVectors(forwardVecRef.current, WORLD_UP).normalize();
      upVecRef.current.crossVectors(rightVecRef.current, forwardVecRef.current).normalize();

      const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const tanHalfH = tanHalfV * aspect;
      const padding = 1.24;
      const maxNdcHalfX = Math.max(0.14, stageWidth / Math.max(1, size.width) / padding);
      const maxNdcHalfY = Math.max(0.14, stageHeight / Math.max(1, size.height) / padding);

      let requiredDist = 2.0;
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
      const desktopOffsetX = -Math.round(size.width * 0.195);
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
      el.dataset.activeSledZ = activeSledZ.toFixed(3);
      el.dataset.drawCount = String(drawCountRef.current);
    }

    if (rootGroupRef.current) {
      stageBoxRef.current.setFromObject(rootGroupRef.current);
    }

    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    if (!stageBoxRef.current.isEmpty()) {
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
    }

    const screenBounds = {
      minX: Number.isFinite(minX) ? Math.round(minX) : 0,
      maxX: Number.isFinite(maxX) ? Math.round(maxX) : 0,
      minY: Number.isFinite(minY) ? Math.round(minY) : 0,
      maxY: Number.isFinite(maxY) ? Math.round(maxY) : 0
    };

    if (el) {
      el.dataset.rackScreenBounds = JSON.stringify(screenBounds);
    }

    if (isMobile) {
      spatialStore.mobileBoundsPx = screenBounds;
      if (el) {
        el.dataset.stageMinX = String(screenBounds.minX);
        el.dataset.stageMaxX = String(screenBounds.maxX);
        el.dataset.stageMinY = String(screenBounds.minY);
        el.dataset.stageMaxY = String(screenBounds.maxY);
        el.dataset.viewOffsetY = String(Math.round(smoothedViewOffsetYRef.current));
      }
    } else if (spatialStore.mobileBoundsPx !== null) {
      spatialStore.mobileBoundsPx = null;
      if (el) {
        delete el.dataset.stageMinX;
        delete el.dataset.stageMaxX;
        delete el.dataset.stageMinY;
        delete el.dataset.stageMaxY;
        delete el.dataset.viewOffsetY;
      }
    }

    const currentSession = SESSIONS[sessionIndex] ?? SESSIONS[0];
    const nextLeaders: LeaderAnchorData[] = [];
    if (currentSession) {
      currentSession.leaders.forEach((leader, idx) => {
        let ax = 0.52;
        let ay = activeSledY;
        let az = activeSledZ + 0.54;

        if (sessionIndex === 0) {
          const anchor = OVERVIEW_ANCHOR_POSITIONS[idx] ?? [0.58, 0, 0.56];
          ax = anchor[0];
          ay = anchor[1];
          az = anchor[2];
        } else if (idx > 0) {
          ax = 0.54 + 0.18 * explode;
          ay = activeSledY;
          az = -0.6 - 0.6 * explode;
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

    if (!moving && typeof window !== 'undefined') {
      const targetDpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
      if (Math.abs(gl.getPixelRatio() - targetDpr) > 0.01) {
        gl.setPixelRatio(targetDpr);
        invalidate();
      }
    }

    if (moving) {
      invalidate();
    }
  });

  return (
    <>
      <directionalLight position={[-5.5, 6.8, 6.2]} intensity={2.5} color="#f5f7ff" />
      <directionalLight position={[6.4, 3.2, 4.4]} intensity={1.65} color="#dce6f7" />
      <directionalLight position={[2.6, 3.4, -6.5]} intensity={1.75} color="#c4b5fd" />
      <directionalLight position={[-3.0, -4.5, 3.2]} intensity={0.65} color="#8b5cf6" />
      <pointLight ref={bayLightRef} color="#a78bfa" intensity={2.8} distance={5.2} decay={2} />

      <group ref={rootGroupRef}>
        <RackChassis42U
          materials={materials}
          leftFrameRef={leftFrameRef}
          rightFrameRef={rightFrameRef}
          backplaneRef={backplaneRef}
          crownRef={crownRef}
          plinthRef={plinthRef}
          dockLedRefs={dockLedRefs}
        />
        <RackSledsGroup
          materials={materials}
          sledRefs={sledRefs}
          sledCoverRefs={sledCoverRefs}
          sledLedRefs={sledLedRefs}
          sledFiberRefs={sledFiberRefs}
        />
      </group>
    </>
  );
}

export function ModularServerRackScene({ isDocumentVisible }: StackSceneProps) {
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
        dpr={[1, 2]}
        shadows={false}
        frameloop={isDocumentVisible ? 'demand' : 'never'}
        camera={{ fov: 34, position: [3.95, 0.48, 7.95], near: 0.1, far: 64 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: isWebDriver,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
        eventSource={rootTarget}
        eventPrefix="client"
      >
        <ServerRackRig stageContainerRef={stageContainerRef} />
      </Canvas>
    </div>
  );
}
