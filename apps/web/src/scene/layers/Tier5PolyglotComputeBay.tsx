import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RUNTIME_BLADES } from '../../data/showcaseData';
import { spatialStore } from '../../store/spatialStore';
import type { MaterialSet } from '../../types/MaterialSet';
import type { RuntimePrismId } from '../../types/RuntimePrismId';
import type { Tier5BladesProps } from '../../types/Tier5BladesProps';
import { chamferBox, GeometryKit, lathe } from '../core/geometryKit';

function RuntimeDiePattern({
  id,
  materials
}: {
  id: RuntimePrismId;
  materials: MaterialSet;
}) {
  const parts = useMemo(() => {
    const core = chamferBox(0.05, 0.016, 0.05, 0.003);
    const bar = chamferBox(0.16, 0.012, 0.024, 0.002);
    const ring = new THREE.TorusGeometry(0.064, 0.01, 10, 28);
    const tile = chamferBox(0.032, 0.014, 0.032, 0.002);
    return { core, bar, ring, tile };
  }, []);

  useEffect(() => {
    return () => {
      parts.core.dispose();
      parts.bar.dispose();
      parts.ring.dispose();
      parts.tile.dispose();
    };
  }, [parts]);

  if (id === 'dotnet') {
    const offsets: Array<[number, number]> = [
      [-0.056, -0.096],
      [0.056, -0.096],
      [-0.056, -0.032],
      [0.056, -0.032],
      [-0.056, 0.032],
      [0.056, 0.032],
      [-0.056, 0.096],
      [0.056, 0.096]
    ];
    return (
      <group position={[0, 0.016, -0.02]}>
        {offsets.map(([x, z], idx) => (
          <mesh key={idx} geometry={parts.core} material={materials.titaniumSatin} position={[x, 0, z]} />
        ))}
      </group>
    );
  }

  if (id === 'golang') {
    return (
      <group position={[0, 0.016, -0.02]}>
        {[-0.095, -0.032, 0.032, 0.095].map((z, idx) => (
          <mesh key={idx} geometry={parts.bar} material={materials.titaniumSatin} position={[0, 0, z]} />
        ))}
        <mesh
          geometry={parts.bar}
          material={materials.copperBus}
          position={[0, 0.008, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
      </group>
    );
  }

  if (id === 'nodejs') {
    return (
      <group position={[0, 0.016, -0.02]}>
        <mesh
          geometry={parts.ring}
          material={materials.titaniumSatin}
          position={[0, 0.004, -0.072]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <mesh
          geometry={parts.ring}
          material={materials.copperBus}
          position={[0, 0.004, 0.072]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <mesh geometry={parts.core} material={materials.steelBrushed} position={[0, 0.005, 0]} />
      </group>
    );
  }

  const coords: Array<[number, number]> = [];
  for (let gx = 0; gx < 4; gx += 1) {
    for (let gz = 0; gz < 4; gz += 1) {
      coords.push([-0.068 + gx * 0.045, -0.085 + gz * 0.056]);
    }
  }
  return (
    <group position={[0, 0.016, -0.02]}>
      {coords.map(([x, z], idx) => (
        <mesh
          key={idx}
          geometry={parts.tile}
          material={idx % 5 === 0 ? materials.copperBus : materials.titaniumSatin}
          position={[x, 0, z]}
        />
      ))}
    </group>
  );
}

interface BladeSharedGeometries {
  sledBase: THREE.BufferGeometry;
  sledRail: THREE.BufferGeometry;
  edgePin: THREE.BufferGeometry;
  diePcb: THREE.BufferGeometry;
  smdCap: THREE.BufferGeometry;
  heatPipeA: THREE.BufferGeometry;
  heatPipeB: THREE.BufferGeometry;
  coolingFin: THREE.BufferGeometry;
  shroudSide: THREE.BufferGeometry;
  shroudEnd: THREE.BufferGeometry;
  viewportGlass: THREE.BufferGeometry;
  torxScrew: THREE.BufferGeometry;
  amberBar: THREE.BufferGeometry;
}

function ComputeBladeUnit({
  id,
  xPos,
  materials,
  shared,
  onSelect
}: {
  id: RuntimePrismId;
  xPos: number;
  materials: MaterialSet;
  shared: BladeSharedGeometries;
  onSelect: () => void;
}) {
  const rootRef = useRef<THREE.Group | null>(null);
  const dieRef = useRef<THREE.Group | null>(null);
  const coolingRef = useRef<THREE.Group | null>(null);
  const shroudRef = useRef<THREE.Group | null>(null);
  const amberMeshRef = useRef<THREE.Mesh | null>(null);
  const pinsContainerRef = useRef<THREE.Group | null>(null);
  const smdContainerRef = useRef<THREE.Group | null>(null);
  const finsContainerRef = useRef<THREE.Group | null>(null);
  const screwsContainerRef = useRef<THREE.Group | null>(null);

  useLayoutEffect(() => {
    if (rootRef.current) rootRef.current.position.set(xPos, 0, 0);
    if (dieRef.current) dieRef.current.position.set(0, 0.022, 0);
    if (coolingRef.current) coolingRef.current.position.set(0, 0.044, 0);
    if (shroudRef.current) shroudRef.current.position.set(0, 0.094, 0);
  }, [xPos]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (pinsContainerRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 16; i += 1) {
        dummy.position.set(-0.128 + i * 0.017, 0.006, -0.51);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('pins', shared.edgePin, materials.copperBus, dummy.matrix, false, false);
      }
      const built = kit.buildInto(pinsContainerRef.current);
      return () => {
        built.forEach((m) => pinsContainerRef.current?.remove(m));
      };
    }
    return undefined;
  }, [materials.copperBus, shared.edgePin]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (smdContainerRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 12; i += 1) {
        const side = i < 6 ? -1 : 1;
        const row = i % 6;
        dummy.position.set(side * 0.125, 0.012, -0.26 + row * 0.095);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('smd', shared.smdCap, materials.ceramicSmd, dummy.matrix, false, false);
      }
      const built = kit.buildInto(smdContainerRef.current);
      return () => {
        built.forEach((m) => smdContainerRef.current?.remove(m));
      };
    }
    return undefined;
  }, [materials.ceramicSmd, shared.smdCap]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (finsContainerRef.current) {
      const kit = new GeometryKit();
      for (let i = 0; i < 14; i += 1) {
        dummy.position.set(0, 0.022, -0.34 + i * 0.048);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('fins', shared.coolingFin, materials.titaniumSatin, dummy.matrix, false, false);
      }
      const built = kit.buildInto(finsContainerRef.current);
      return () => {
        built.forEach((m) => finsContainerRef.current?.remove(m));
      };
    }
    return undefined;
  }, [materials.titaniumSatin, shared.coolingFin]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (screwsContainerRef.current) {
      const kit = new GeometryKit();
      const coords: Array<[number, number]> = [
        [-0.145, -0.46],
        [0.145, -0.46],
        [-0.145, 0.46],
        [0.145, 0.46]
      ];
      coords.forEach(([sx, sz]) => {
        dummy.position.set(sx, 0.014, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        kit.add('screws', shared.torxScrew, materials.titaniumSatin, dummy.matrix, false, false);
      });
      const built = kit.buildInto(screwsContainerRef.current);
      return () => {
        built.forEach((m) => screwsContainerRef.current?.remove(m));
      };
    }
    return undefined;
  }, [materials.titaniumSatin, shared.torxScrew]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = spatialStore.reducedMotion ? 1 : 1 - Math.exp(-15 * dt);
    const isActive = spatialStore.activeBlade === id;
    const teardown = isActive ? spatialStore.bladeTeardown : 0;
    let moving = false;

    if (amberMeshRef.current) {
      const desiredMat = isActive ? materials.amberFilament : materials.amberDim;
      if (amberMeshRef.current.material !== desiredMat) {
        amberMeshRef.current.material = desiredMat;
        moving = true;
      }
    }

    const step = (curr: number, target: number): number => {
      if (Math.abs(target - curr) < 0.003 || alpha >= 1) {
        return target;
      }
      moving = true;
      return THREE.MathUtils.lerp(curr, target, alpha);
    };

    if (rootRef.current) {
      const targetZ = isActive ? teardown * 0.3 : 0;
      rootRef.current.position.z = step(rootRef.current.position.z, targetZ);
    }
    if (dieRef.current) {
      const targetY = 0.022 + teardown * 0.1;
      dieRef.current.position.y = step(dieRef.current.position.y, targetY);
    }
    if (coolingRef.current) {
      const targetY = 0.044 + teardown * 0.23;
      coolingRef.current.position.y = step(coolingRef.current.position.y, targetY);
    }
    if (shroudRef.current) {
      const targetY = 0.094 + teardown * 0.37;
      shroudRef.current.position.y = step(shroudRef.current.position.y, targetY);
    }

    if (moving) {
      invalidate();
    }
  });

  return (
    <group
      ref={rootRef}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group>
        <mesh geometry={shared.sledBase} material={materials.anodizedGraphite} />
        <mesh geometry={shared.sledRail} material={materials.steelBrushed} position={[-0.162, 0.008, 0]} />
        <mesh geometry={shared.sledRail} material={materials.steelBrushed} position={[0.162, 0.008, 0]} />
        <group ref={pinsContainerRef} />
      </group>

      <group ref={dieRef}>
        <mesh geometry={shared.diePcb} material={materials.siliconDie} />
        <RuntimeDiePattern id={id} materials={materials} />
        <group ref={smdContainerRef} />
      </group>

      <group ref={coolingRef}>
        <mesh geometry={shared.heatPipeA} material={materials.copperBus} />
        <mesh geometry={shared.heatPipeB} material={materials.copperBus} />
        <group ref={finsContainerRef} />
      </group>

      <group ref={shroudRef}>
        <mesh geometry={shared.shroudSide} material={materials.shroudShell} position={[-0.136, 0, 0]} />
        <mesh geometry={shared.shroudSide} material={materials.shroudShell} position={[0.136, 0, 0]} />
        <mesh geometry={shared.shroudEnd} material={materials.shroudShell} position={[0, 0, -0.43]} />
        <mesh geometry={shared.shroudEnd} material={materials.shroudShell} position={[0, 0, 0.43]} />
        <mesh geometry={shared.viewportGlass} material={materials.opticalSlab} position={[0, 0.006, 0]} />
        <mesh
          ref={amberMeshRef}
          geometry={shared.amberBar}
          material={materials.amberDim}
          position={[0, 0.004, 0.506]}
        />
        <group ref={screwsContainerRef} />
      </group>
    </group>
  );
}

export function Tier5PolyglotComputeBay({ materials, onSelectBlade }: Tier5BladesProps) {
  const shared = useMemo<BladeSharedGeometries>(() => {
    const sledBase = chamferBox(0.32, 0.018, 1.0, 0.003);
    const sledRail = chamferBox(0.016, 0.024, 1.02, 0.002);
    const edgePin = chamferBox(0.007, 0.005, 0.036, 0.001);
    const diePcb = chamferBox(0.292, 0.014, 0.9, 0.002);
    const smdCap = chamferBox(0.018, 0.01, 0.012, 0.001);

    const pipeCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.088, 0.006, -0.37),
      new THREE.Vector3(-0.052, 0.024, -0.14),
      new THREE.Vector3(-0.052, 0.024, 0.14),
      new THREE.Vector3(-0.088, 0.006, 0.34)
    ]);
    const pipeCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.088, 0.006, -0.37),
      new THREE.Vector3(0.052, 0.024, -0.14),
      new THREE.Vector3(0.052, 0.024, 0.14),
      new THREE.Vector3(0.088, 0.006, 0.34)
    ]);

    const heatPipeA = new THREE.TubeGeometry(pipeCurveA, 18, 0.0085, 8, false);
    const heatPipeB = new THREE.TubeGeometry(pipeCurveB, 18, 0.0085, 8, false);
    const coolingFin = chamferBox(0.268, 0.038, 0.006, 0.001);

    const shroudSide = chamferBox(0.052, 0.02, 1.0, 0.004);
    const shroudEnd = chamferBox(0.32, 0.02, 0.14, 0.004);
    const viewportGlass = chamferBox(0.214, 0.006, 0.72, 0.001);
    const torxScrew = lathe(
      [
        [0.011, 0],
        [0.011, 0.005],
        [0.006, 0.008],
        [0.001, 0.008]
      ],
      8
    );
    const amberBar = chamferBox(0.18, 0.007, 0.008, 0.001);

    return {
      sledBase,
      sledRail,
      edgePin,
      diePcb,
      smdCap,
      heatPipeA,
      heatPipeB,
      coolingFin,
      shroudSide,
      shroudEnd,
      viewportGlass,
      torxScrew,
      amberBar
    };
  }, []);

  const bayGeometries = useMemo(() => {
    const rearManifold = chamferBox(1.76, 0.14, 0.1, 0.008);
    const sideWall = chamferBox(0.055, 0.14, 1.18, 0.006);
    const dividerRail = chamferBox(0.018, 0.09, 1.06, 0.003);
    const bottomCrossbar = chamferBox(1.76, 0.016, 0.12, 0.003);
    return { rearManifold, sideWall, dividerRail, bottomCrossbar };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(shared).forEach((geo) => geo.dispose());
      Object.values(bayGeometries).forEach((geo) => geo.dispose());
    };
  }, [bayGeometries, shared]);

  const dividerXPositions = [-0.38, 0, 0.38];

  return (
    <group>
      <mesh geometry={bayGeometries.rearManifold} material={materials.anodizedGraphite} position={[0, 0.05, -0.57]} />
      <mesh geometry={bayGeometries.sideWall} material={materials.steelBrushed} position={[-0.86, 0.05, 0]} />
      <mesh geometry={bayGeometries.sideWall} material={materials.steelBrushed} position={[0.86, 0.05, 0]} />
      <mesh geometry={bayGeometries.bottomCrossbar} material={materials.anodizedDark} position={[0, -0.018, 0.46]} />
      <mesh geometry={bayGeometries.bottomCrossbar} material={materials.anodizedDark} position={[0, -0.018, -0.46]} />

      {dividerXPositions.map((dx, idx) => (
        <mesh key={idx} geometry={bayGeometries.dividerRail} material={materials.steelBrushed} position={[dx, 0.032, 0]} />
      ))}

      {RUNTIME_BLADES.map((blade) => (
        <ComputeBladeUnit
          key={blade.id}
          id={blade.id}
          xPos={blade.xOffset}
          materials={materials}
          shared={shared}
          onSelect={() => onSelectBlade(blade.id)}
        />
      ))}
    </group>
  );
}
