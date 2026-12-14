import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import * as THREE from 'three';
import { SESSIONS } from '../data/showcaseData';
import { resolveSessionFromProgress, spatialStore } from '../store/spatialStore';
import type { LeaderAnchorData } from '../types/LeaderAnchorData';
import type { StackSceneProps } from '../types/StackSceneProps';
import { buildStudioEnvironment } from './core/buildStudioEnvironment';
import { createMaterialSet } from './core/materials';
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

const LAYER_OUTER_RADIUS: number[] = [
  1.3,
  1.14,
  1.02,
  1.18,
  0.64,
  0.86,
  0.86,
  0.9,
  0.58,
  0.82,
  0.74,
  0.68,
  0.55,
  0.38,
  0.25,
  0.42
];

const OVERVIEW_ANCHOR_LAYERS: number[] = [0, 3, 5, 7, 8, 11, 14];

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function ChandelierRigAndAssembly({
  stageContainerRef
}: {
  stageContainerRef: RefObject<HTMLDivElement | null>;
}) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const layerRefs = useRef<Array<THREE.Group | null>>(Array.from({ length: 16 }, () => null));

  const smoothedProgressRef = useRef(0);
  const smoothedLookRef = useRef(new THREE.Vector3(-0.62, 0.0, 0));
  const desiredCamRef = useRef(new THREE.Vector3(-0.1, 0.28, 8.2));
  const desiredLookRef = useRef(new THREE.Vector3(-0.62, 0.0, 0));
  const projVecRef = useRef(new THREE.Vector3());
  const dirVecRef = useRef(new THREE.Vector3());
  const forwardVecRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());
  const upVecRef = useRef(new THREE.Vector3());
  const relVecRef = useRef(new THREE.Vector3());
  const stageBoxRef = useRef(new THREE.Box3());
  const layerBoxRef = useRef(new THREE.Box3());

  const smoothedViewOffsetYRef = useRef(0);
  const appliedViewOffsetYRef = useRef(Number.NaN);
  const appliedViewWidthRef = useRef(0);
  const appliedViewHeightRef = useRef(0);
  const hasViewOffsetRef = useRef(false);

  const studio = useMemo(() => buildStudioEnvironment(gl), [gl]);
  const materials = useMemo(() => createMaterialSet(studio.envTexture), [studio.envTexture]);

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
    const alpha = spatialStore.reducedMotion ? 1 : 1 - Math.exp(-14 * dt);
    let moving = false;

    const trackLerp = (current: number, target: number, factor: number, epsilon = 0.0025): number => {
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
      materials.silverOuterShell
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
      const targetFov = isMobile ? 38 : 32;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
        moving = true;
      }
    }

    const splitOffset = sessionIndex === 0 ? 0 : isMobile ? 0.14 : 0.22;
    const explodeSpacing = isMobile ? 0.085 : 0.135;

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

    const autoYaw = sessionIndex === 0 ? 0.08 : ((sessionIndex % 6) - 2.5) * 0.11;
    const targetYaw = isMobile ? spatialStore.targetYaw + autoYaw * 0.35 : autoYaw;
    spatialStore.userYaw = trackLerp(spatialStore.userYaw, targetYaw, alpha);
    if (rootGroupRef.current) {
      rootGroupRef.current.rotation.y = spatialStore.userYaw;
      rootGroupRef.current.updateMatrixWorld(true);
    }

    const aspect = size.width / Math.max(1, size.height);
    const clampedAspect = Math.max(1.25, Math.min(2.45, aspect));
    const wideShift = isMobile ? 0 : -(0.7 + (clampedAspect - 1.25) * 0.44);
    const activeLayerY = layerRefs.current[sessionIndex]?.position.y ?? 0;

    if (isMobile) {
      desiredCamRef.current.set(0.35, 0.25, 7.6);
      desiredLookRef.current.set(0, 0, 0);
    } else if (explode > 0.01) {
      desiredCamRef.current.set(wideShift + 0.55, 0.28, 12.6);
      desiredLookRef.current.set(wideShift, -0.02, 0);
    } else if (sessionIndex === 0) {
      desiredCamRef.current.set(wideShift + 0.45, 0.24, 9.0);
      desiredLookRef.current.set(wideShift, -0.03, 0);
    } else {
      const clampedTargetY = Math.max(-1.05, Math.min(1.05, activeLayerY * 0.62));
      const focusDist = sessionIndex <= 2 || sessionIndex >= 13 ? 7.8 : 7.35;
      desiredCamRef.current.set(wideShift + 0.58, clampedTargetY + 0.26, focusDist);
      desiredLookRef.current.set(wideShift, clampedTargetY, 0);
    }

    if (isMobile && camera instanceof THREE.PerspectiveCamera) {
      stageBoxRef.current.makeEmpty();
      for (let i = 0; i < layerRefs.current.length; i += 1) {
        const grp = layerRefs.current[i];
        if (grp && grp.visible) {
          layerBoxRef.current.setFromObject(grp);
          if (!layerBoxRef.current.isEmpty()) {
            stageBoxRef.current.union(layerBoxRef.current);
          }
        }
      }

      if (stageBoxRef.current.isEmpty()) {
        stageBoxRef.current.set(
          new THREE.Vector3(-1.34, -1.96, -1.34),
          new THREE.Vector3(1.34, 1.9, 1.34)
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
      const baseDist = Math.max(0.5, dirVecRef.current.length());
      dirVecRef.current.divideScalar(baseDist);

      forwardVecRef.current.copy(dirVecRef.current).negate();
      rightVecRef.current.crossVectors(forwardVecRef.current, WORLD_UP).normalize();
      upVecRef.current.crossVectors(rightVecRef.current, forwardVecRef.current).normalize();

      const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const tanHalfH = tanHalfV * aspect;
      const padding = 1.18;
      const maxNdcHalfX = Math.max(0.12, stageWidth / Math.max(1, size.width) / padding);
      const maxNdcHalfY = Math.max(0.12, stageHeight / Math.max(1, size.height) / padding);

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

    if (currentSession) {
      currentSession.leaders.forEach((leader, idx) => {
        const targetLayerIdx =
          sessionIndex === 0
            ? (OVERVIEW_ANCHOR_LAYERS[idx] ?? Math.min(15, idx * 2))
            : sessionIndex;
        const anchorYBase =
          layerRefs.current[targetLayerIdx]?.position.y ?? HOME_LAYER_Y[targetLayerIdx] ?? 0;
        const radius = LAYER_OUTER_RADIUS[targetLayerIdx] ?? 0.72;
        const spreadY =
          sessionIndex === 0 ? 0 : (0.5 - idx / Math.max(1, currentSession.leaders.length - 1)) * 0.14;
        const anchorZ = idx % 2 === 0 ? 0.14 : -0.06;

        const [sx, sy] = projectToScreen(radius * 0.94, anchorYBase + spreadY, anchorZ);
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
      <directionalLight position={[-5.2, 6.8, 5.4]} intensity={2.65} color="#fff7e8" />
      <directionalLight position={[5.6, 2.8, 3.2]} intensity={1.15} color="#dbe4f3" />
      <directionalLight position={[2.4, 3.2, -5.8]} intensity={1.55} color="#ffe3b5" />
      <directionalLight position={[0, -4.5, 2.5]} intensity={0.45} color="#c4b5fd" />

      <group ref={rootGroupRef}>
        <ChandelierUpperLayers materials={materials} layerRefs={layerRefs} />
        <ChandelierMidLayers materials={materials} layerRefs={layerRefs} />
        <ChandelierLowerLayers materials={materials} layerRefs={layerRefs} />
      </group>
    </>
  );
}

export function QuantumChandelierScene({ isDocumentVisible }: StackSceneProps) {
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
        camera={{ fov: 32, position: [-0.1, 0.28, 8.2], near: 0.1, far: 48 }}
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
        <ChandelierRigAndAssembly stageContainerRef={stageContainerRef} />
      </Canvas>
    </div>
  );
}
