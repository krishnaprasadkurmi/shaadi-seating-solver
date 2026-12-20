import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Seat, Theme, Venue } from '../../types';
import { VenueKit3D } from './VenueKit3D';

function GentleOrbitCamera({ stageMode }: { stageMode: boolean }) {
  const angleRef = useRef(0);
  useFrame(({ camera }, delta) => {
    angleRef.current += Math.min(delta, 0.05) * (stageMode ? 0.16 : 0.12);
    const radius = stageMode ? 12.2 : 24;
    const y = stageMode ? 4.4 : 11.5;
    const targetZ = stageMode ? -12.5 : -2;
    const a = Math.sin(angleRef.current) * (stageMode ? 0.42 : 0.52);
    camera.position.set(
      Math.sin(a) * radius,
      y,
      targetZ + Math.cos(a) * radius
    );
    camera.lookAt(0, stageMode ? 2.1 : 1.5, stageMode ? -13.2 : -6.5);
  });
  return null;
}

interface VenuePreviewCanvasProps {
  venue: Venue;
  theme: Theme;
  seats: Seat[];
  stageMode?: boolean;
  className?: string;
}

export const VenuePreviewCanvas: React.FC<VenuePreviewCanvasProps> = ({
  venue,
  theme,
  seats,
  stageMode = false,
  className = 'h-full w-full',
}) => {
  // Show a subset of seats for ultra-fast mini previews on gallery cards
  const displaySeats = stageMode ? seats.filter((s) => s.tableNumber <= 12) : seats.filter((s) => s.tableNumber <= 24);

  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: theme.tokens.wall }}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: 46, near: 0.3, far: 95, position: [0, 9, 14] }}
      >
        <color attach="background" args={[theme.tokens.wall]} />
        <fog attach="fog" args={[theme.tokens.wall, 22, 62]} />
        <ambientLight intensity={venue.indoor ? 0.65 : 0.48} color="#FFF2DC" />
        <directionalLight position={[8, 18, 10]} intensity={1.0} color="#FFE5B8" />
        <pointLight
          position={[venue.stage.x, venue.stage.height + 3.4, venue.stage.z + 2]}
          intensity={34}
          distance={30}
          color={theme.tokens.accent}
        />
        <GentleOrbitCamera stageMode={stageMode} />
        <VenueKit3D
          venue={venue}
          theme={theme}
          seats={displaySeats}
          showSilhouettes={false}
        />
      </Canvas>
    </div>
  );
};
