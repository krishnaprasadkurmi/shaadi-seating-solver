import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Seat, SeatView, Theme, Venue } from '../../types';
import { VenueKit3D } from './VenueKit3D';

function FirstPersonCameraRig({
  seatView,
  yawOffset,
  pitchOffset,
}: {
  seatView: SeatView;
  yawOffset: number;
  pitchOffset: number;
}) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const curLook = useRef(new THREE.Vector3(0, 2, -12));

  useEffect(() => {
    targetPos.current.set(seatView.eyePos.x, seatView.eyePos.y, seatView.eyePos.z);
    targetLook.current.set(seatView.lookAt.x, seatView.lookAt.y, seatView.lookAt.z);
  }, [seatView]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpSpeed = 1 - Math.exp(-8 * dt);
    camera.position.lerp(targetPos.current, lerpSpeed);

    const dir = targetLook.current.clone().sub(targetPos.current).normalize();
    const euler = new THREE.Euler(pitchOffset, yawOffset, 0, 'YXZ');
    dir.applyEuler(euler);
    const desired = targetPos.current.clone().add(dir.multiplyScalar(14));
    curLook.current.lerp(desired, lerpSpeed);
    camera.lookAt(curLook.current);
  });

  return null;
}

class CanvasErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface SeatViewCanvasProps {
  venue: Venue;
  theme: Theme;
  seats: Seat[];
  seatView: SeatView;
  compact?: boolean;
}

export const SeatViewCanvas: React.FC<SeatViewCanvasProps> = ({
  venue,
  theme,
  seats,
  seatView,
  compact = false,
}) => {
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0);
  const dragging = useRef(false);
  const lastPt = useRef({ x: 0, y: 0 });

  // Re-center head when switching seats
  useEffect(() => {
    setYaw(0);
    setPitch(0);
  }, [seatView.seatId]);

  const fallback = (
    <div
      className="flex h-full w-full flex-col items-center justify-center rounded-xl p-6 text-center"
      style={{
        background: `linear-gradient(180deg, ${theme.tokens.wall}, ${theme.tokens.primary})`,
      }}
    >
      <p className="font-display text-2xl font-semibold" style={{ color: theme.tokens.text }}>
        Table {seatView.tableNumber}, Seat {seatView.seatIndex}
      </p>
      <p className="mt-1 text-sm" style={{ color: theme.tokens.muted }}>
        {seatView.summary}
      </p>
    </div>
  );

  return (
    <div
      className="relative h-full w-full select-none overflow-hidden rounded-xl"
      style={{ background: theme.tokens.wall, cursor: compact ? 'default' : 'grab' }}
      onPointerDown={(e) => {
        if (compact) return;
        dragging.current = true;
        lastPt.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!dragging.current || compact) return;
        const dx = e.clientX - lastPt.current.x;
        const dy = e.clientY - lastPt.current.y;
        lastPt.current = { x: e.clientX, y: e.clientY };
        setYaw((y) => Math.max(-0.55, Math.min(0.55, y - dx * 0.004)));
        setPitch((p) => Math.max(-0.22, Math.min(0.28, p - dy * 0.003)));
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerLeave={() => {
        dragging.current = false;
      }}
    >
      <CanvasErrorBoundary fallback={fallback}>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{
            fov: 60,
            near: 0.12,
            far: 90,
            position: [seatView.eyePos.x, seatView.eyePos.y, seatView.eyePos.z],
          }}
        >
          <color attach="background" args={[theme.tokens.wall]} />
          <fog attach="fog" args={[theme.tokens.wall, 16, 48]} />
          <ambientLight intensity={venue.indoor ? 0.58 : 0.42} color="#FFF1DB" />
          <hemisphereLight args={['#FFE8C8', '#221517', 0.55]} />
          <directionalLight
            position={[6, 14, -4]}
            intensity={0.95}
            color="#FFE2B0"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight
            position={[venue.stage.x, venue.stage.height + 3.2, venue.stage.z + 1.5]}
            intensity={28}
            distance={24}
            color={theme.tokens.accent}
          />
          <FirstPersonCameraRig seatView={seatView} yawOffset={yaw} pitchOffset={pitch} />
          <VenueKit3D
            venue={venue}
            theme={theme}
            seats={seats}
            selectedSeatId={seatView.seatId}
            foregroundTableId={seatView.tableId}
            showSilhouettes={true}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {!compact && (
        <>
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 text-xs backdrop-blur-md">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                background:
                  seatView.sightline >= 0.8
                    ? '#4ADE80'
                    : seatView.sightline >= 0.6
                    ? '#FBBF24'
                    : '#F87171',
              }}
            />
            <span className="font-medium text-white">
              First-person · Eye height 1.15 m · FOV 60°
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 text-[11px] text-white/80 backdrop-blur-md">
            Drag to look around · Table {seatView.tableNumber}, Seat {seatView.seatIndex}
          </div>
        </>
      )}
    </div>
  );
};
