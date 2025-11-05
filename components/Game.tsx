"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls, Sky } from "@react-three/drei";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";

type V3 = [number, number, number];

type Voxel = { key: string; position: V3; color: string };

function keyFor(x: number, y: number, z: number) {
  return `${x}|${y}|${z}`;
}

function generateHeight(x: number, z: number) {
  const h = Math.sin(x * 0.2) * 2 + Math.cos(z * 0.25) * 2 + Math.sin((x + z) * 0.15) * 1.5;
  return Math.floor(2 + h * 0.6);
}

function makeWorld(size = 32): Map<string, Voxel> {
  const vox = new Map<string, Voxel>();
  for (let x = -size; x < size; x++) {
    for (let z = -size; z < size; z++) {
      const h = generateHeight(x, z);
      for (let y = 0; y < h; y++) {
        const color = y === h - 1 ? "#55aa55" : y > 0 ? "#8B6D5C" : "#444444";
        const k = keyFor(x, y, z);
        vox.set(k, { key: k, position: [x, y, z], color });
      }
    }
  }
  return vox;
}

function useMovement(enabled: boolean) {
  const { camera } = useThree();
  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const keys = useRef<Record<string, boolean>>({});

  useEffect(() => {
    const down = (e: KeyboardEvent) => (keys.current[e.code] = true);
    const up = (e: KeyboardEvent) => (keys.current[e.code] = false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useFrame((_s, dt) => {
    if (!enabled) return;
    const v = velocity.current;
    v.x -= v.x * 8 * dt;
    v.y -= v.y * 8 * dt;
    v.z -= v.z * 8 * dt;

    const speed = 10;
    const isForward = keys.current["KeyW"];
    const isBackward = keys.current["KeyS"];
    const isLeft = keys.current["KeyA"];
    const isRight = keys.current["KeyD"];
    const isUp = keys.current["Space"];
    const isDown = keys.current["ShiftLeft"] || keys.current["ShiftRight"];

    const dir = direction.current;
    dir.set(Number(isRight) - Number(isLeft), 0, Number(isBackward) - Number(isForward));
    dir.normalize();

    // Move in camera space
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0; // constrain planar forward
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).negate();

    const move = new THREE.Vector3();
    move.addScaledVector(forward, -dir.z * speed * dt);
    move.addScaledVector(right, dir.x * speed * dt);

    if (isUp) move.y += speed * dt;
    if (isDown) move.y -= speed * dt;

    camera.position.add(move);
  });
}

function Blocks({ voxels, onRemove, onPlace }: { voxels: Map<string, Voxel>; onRemove: (k: string) => void; onPlace: (pos: V3) => void; }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff" }), []);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  // Right-click place adjacent block
  const handleContextMenu = (e: any) => {
    e.stopPropagation();
    e.preventDefault();
    const n = e?.face?.normal as THREE.Vector3 | undefined;
    if (!n) return;
    const p = e.object.position as THREE.Vector3;
    const newPos: V3 = [p.x + n.x, p.y + n.y, p.z + n.z];
    onPlace(newPos);
  };

  return (
    <group>
      {Array.from(voxels.values()).map(v => (
        <mesh
          key={v.key}
          position={v.position}
          geometry={geo}
          onClick={(e) => { e.stopPropagation(); onRemove(v.key); }}
          onContextMenu={handleContextMenu}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={v.color} />
        </mesh>
      ))}
    </group>
  );
}

export default function Game({ locked }: { locked: boolean }) {
  const [voxels, setVoxels] = useState<Map<string, Voxel>>(() => makeWorld(24));

  const remove = (k: string) => setVoxels(prev => {
    const next = new Map(prev);
    next.delete(k);
    return next;
  });
  const place = (pos: V3) => setVoxels(prev => {
    const [x, y, z] = pos.map(Math.round) as V3;
    const k = keyFor(x, y, z);
    if (prev.has(k)) return prev;
    const next = new Map(prev);
    next.set(k, { key: k, position: [x, y, z], color: "#55aa55" });
    return next;
  });

  return (
    <Canvas shadows camera={{ position: [0, 10, 20], fov: 75 }}>
      <Sky sunPosition={[100, 40, 100]} turbidity={8} rayleigh={1.5} mieCoefficient={0.005} mieDirectionalG={0.7} />
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 20, 10]}
        castShadow
        intensity={1.0}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />

      <gridHelper args={[200, 200, "#ffffff", "#888888"]} position={[0, -0.5, 0]} />

      <Blocks voxels={voxels} onRemove={remove} onPlace={place} />

      <PointerControls enabled={locked} />
      <Movement enabled={locked} />
    </Canvas>
  );
}

function PointerControls({ enabled }: { enabled: boolean }) {
  const controlsRef = useRef<any>(null);
  // PointerLockControls renders even if disabled; we'll manage lock via enabled
  return <PointerLockControls ref={controlsRef} enabled={enabled} makeDefault />;
}

function Movement({ enabled }: { enabled: boolean }) {
  useMovement(enabled);
  return null;
}
