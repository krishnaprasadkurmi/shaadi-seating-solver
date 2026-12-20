import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Guest, MoveDiff, Seat, SolveResult, Theme, Venue } from '../../types';
import { VenueKit3D } from './VenueKit3D';

function GuestOrbs({
  seats,
  guests,
  solveResult,
  animProgress,
  isSolving,
  movedSet,
  rippleMode,
}: {
  seats: Seat[];
  guests: Guest[];
  solveResult: SolveResult | null;
  animProgress: number;
  isSolving: boolean;
  movedSet: Set<string>;
  rippleMode: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  const guestById = useMemo(() => new Map(guests.map((g) => [g.id, g])), [guests]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();

    seats.forEach((s, idx) => {
      const g = s.guestId ? guestById.get(s.guestId) : undefined;
      if (!g) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        return;
      }

      const isMoved = movedSet.has(g.id);
      let lift = 0;
      if (isSolving) {
        // Weightless-solve animation: float up smoothly and descend into assigned seats!
        const phase = Math.sin(animProgress * Math.PI);
        lift = phase * (3.2 + Math.sin(t * 2.5 + idx * 0.17) * 0.85);
      } else if (rippleMode && isMoved) {
        lift = 0.65 + Math.abs(Math.sin(t * 2.8 + idx)) * 0.9;
      }

      dummy.position.set(s.x, 1.38 + lift, s.z);
      const sc = isMoved ? 1.45 : g.isVip ? 1.2 : g.isElder ? 1.12 : 0.92;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      if (rippleMode && isMoved) {
        color.set('#F6A821'); // gold highlight for moved guests
      } else if (rippleMode && !isMoved) {
        color.set('#475569'); // muted slate for frozen guests
      } else if (g.needsWheelchair) {
        color.set('#38BDF8');
      } else if (g.isVip) {
        color.set('#F6A821');
      } else if (g.family === 'bride') {
        color.set('#FB7185');
      } else if (g.family === 'groom') {
        color.set('#60A5FA');
      } else {
        color.set('#A7F3D0');
      }
      mesh.setColorAt(idx, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, seats.length]}>
      <sphereGeometry args={[0.24, 12, 12]} />
      <meshStandardMaterial roughness={0.28} metalness={0.3} emissive="#201008" emissiveIntensity={0.25} />
    </instancedMesh>
  );
}

function GoldRippleTrails({ moves }: { moves: MoveDiff[] }) {
  return (
    <group>
      {moves.map((m) => {
        const start = m.fromPos
          ? new THREE.Vector3(m.fromPos.x, 1.5, m.fromPos.z)
          : new THREE.Vector3(0, 2.2, 18); // late RSVP arrives from entrance
        const end = new THREE.Vector3(m.toPos.x, 1.5, m.toPos.z);
        const mid = start.clone().lerp(end, 0.5);
        mid.y += Math.min(7.5, 2.5 + start.distanceTo(end) * 0.25);
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const points = curve.getPoints(32);
        return (
          <Line
            key={m.guestId}
            points={points}
            color="#F6A821"
            lineWidth={2.5}
            transparent
            opacity={0.92}
          />
        );
      })}
    </group>
  );
}

interface SolveTheatreCanvasProps {
  venue: Venue;
  theme: Theme;
  seats: Seat[];
  guests: Guest[];
  solveResult: SolveResult | null;
  animProgress: number;
  isSolving: boolean;
  rippleMode?: boolean;
}

export const SolveTheatreCanvas: React.FC<SolveTheatreCanvasProps> = ({
  venue,
  theme,
  seats,
  guests,
  solveResult,
  animProgress,
  isSolving,
  rippleMode = false,
}) => {
  const movedSet = useMemo(
    () => new Set((solveResult?.movedGuests ?? []).map((m) => m.guestId)),
    [solveResult]
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl" style={{ background: theme.tokens.wall }}>
      <Canvas
        dpr={[1, 1.6]}
        camera={{ fov: 44, near: 0.4, far: 120, position: [19, 17, 24] }}
      >
        <color attach="background" args={[theme.tokens.wall]} />
        <fog attach="fog" args={[theme.tokens.wall, 32, 78]} />
        <ambientLight intensity={0.58} color="#FFF0D6" />
        <directionalLight position={[12, 24, 14]} intensity={0.95} color="#FFE4B5" />
        <pointLight
          position={[venue.stage.x, venue.stage.height + 4, venue.stage.z + 2]}
          intensity={35}
          distance={36}
          color={theme.tokens.accent}
        />
        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          maxPolarAngle={Math.PI * 0.46}
          minDistance={10}
          maxDistance={48}
          target={[0, 1.2, 0]}
        />
        <VenueKit3D venue={venue} theme={theme} seats={seats} showSilhouettes={false} />
        <GuestOrbs
          seats={seats}
          guests={guests}
          solveResult={solveResult}
          animProgress={animProgress}
          isSolving={isSolving}
          movedSet={movedSet}
          rippleMode={rippleMode}
        />
        {rippleMode && solveResult && solveResult.movedGuests.length > 0 && (
          <GoldRippleTrails moves={solveResult.movedGuests} />
        )}
      </Canvas>
      <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs text-white/90 backdrop-blur-md">
        {rippleMode
          ? `Minimal-move ripple · ${movedSet.size} gold trails`
          : isSolving
          ? 'Guests lifting off to find optimal seats…'
          : 'Drag to orbit · Scroll to zoom'}
      </div>
    </div>
  );
};
