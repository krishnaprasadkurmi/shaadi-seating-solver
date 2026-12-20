import React, { useMemo } from 'react';
import type { Seat, Theme, Venue } from '../../types';

interface VenueKit3DProps {
  venue: Venue;
  theme: Theme;
  seats: Seat[];
  selectedSeatId?: string;
  showSilhouettes?: boolean;
  foregroundTableId?: string | null;
  hideGuestChairIds?: Set<string>;
}

const SILHOUETTE_COLORS = ['#8B3A4A', '#4B5B6E', '#7A5438', '#3F5D50', '#6E456B', '#9E6240', '#2E466E'];

function FloralCluster({
  position,
  colors,
  scale = 1,
}: {
  position: [number, number, number];
  colors: [string, string, string, string];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.08, 0]}>
        <dodecahedronGeometry args={[0.16, 1]} />
        <meshStandardMaterial color={colors[0]} roughness={0.7} />
      </mesh>
      <mesh position={[0.12, 0.03, 0.07]}>
        <dodecahedronGeometry args={[0.12, 1]} />
        <meshStandardMaterial color={colors[1]} roughness={0.75} />
      </mesh>
      <mesh position={[-0.12, 0.03, 0.05]}>
        <dodecahedronGeometry args={[0.12, 1]} />
        <meshStandardMaterial color={colors[2]} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.02, -0.12]}>
        <dodecahedronGeometry args={[0.13, 1]} />
        <meshStandardMaterial color={colors[3]} roughness={0.7} />
      </mesh>
    </group>
  );
}

function CoupleThrones({
  y,
  z,
  offset,
  theme,
}: {
  y: number;
  z: number;
  offset: number;
  theme: Theme;
}) {
  const thronePositions: [number, number, number][] = [
    [-offset, y, z - 0.35],
    [offset, y, z - 0.35],
  ];
  return (
    <group>
      {thronePositions.map((pos, idx) => (
        <group key={idx} position={pos}>
          {/* Base cushion */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[1.05, 0.45, 0.85]} />
            <meshStandardMaterial color={theme.tokens.cloth} roughness={0.55} />
          </mesh>
          {/* Ornate high back */}
          <mesh position={[0, 0.92, -0.34]} castShadow>
            <boxGeometry args={[1.08, 1.35, 0.16]} />
            <meshStandardMaterial color={theme.tokens.primary} roughness={0.45} />
          </mesh>
          {/* Gold arch crest */}
          <mesh position={[0, 1.62, -0.34]}>
            <cylinderGeometry args={[0.52, 0.54, 0.14, 24, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color={theme.tokens.accent} metalness={0.72} roughness={0.28} />
          </mesh>
          {/* Armrests */}
          <mesh position={[-0.48, 0.52, 0.02]}>
            <boxGeometry args={[0.12, 0.32, 0.78]} />
            <meshStandardMaterial color={theme.tokens.accent} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0.48, 0.52, 0.02]}>
            <boxGeometry args={[0.12, 0.32, 0.78]} />
            <meshStandardMaterial color={theme.tokens.accent} metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Stylized couple silhouette */}
          <group position={[0, 0.48, 0.06]}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.19, 0.28, 0.72, 16]} />
              <meshStandardMaterial
                color={idx === 0 ? theme.tokens.primary : theme.tokens.cloth}
                roughness={0.6}
              />
            </mesh>
            <mesh position={[0, 0.98, 0]}>
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshStandardMaterial color="#8A5E42" roughness={0.7} />
            </mesh>
            {/* Accent dupatta / turban glow */}
            <mesh position={[0, 1.07, -0.02]}>
              <sphereGeometry args={[0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              <meshStandardMaterial color={theme.tokens.accent} roughness={0.45} metalness={0.25} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

function MandapStage({ venue, theme }: { venue: Venue; theme: Theme }) {
  const { stage } = venue;
  const hw = stage.width * 0.34;
  const hd = stage.depth * 0.34;
  const pH = 3.85;
  const corners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ];

  return (
    <group position={[stage.x, 0, stage.z]}>
      {/* Platform */}
      <mesh position={[0, stage.height / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[stage.width, stage.height, stage.depth]} />
        <meshStandardMaterial color={theme.tokens.primary} roughness={0.65} />
      </mesh>
      {/* Platform accent trim */}
      <mesh position={[0, stage.height + 0.02, 0]} receiveShadow>
        <boxGeometry args={[stage.width - 0.16, 0.05, stage.depth - 0.16]} />
        <meshStandardMaterial color={theme.tokens.carpet} roughness={0.8} />
      </mesh>
      <mesh position={[0, stage.height - 0.04, stage.depth / 2 + 0.02]}>
        <boxGeometry args={[stage.width, 0.08, 0.06]} />
        <meshStandardMaterial color={theme.tokens.accent} metalness={0.65} roughness={0.3} />
      </mesh>

      {/* Steps */}
      <mesh position={[0, stage.height * 0.25, stage.depth / 2 + 0.35]} receiveShadow>
        <boxGeometry args={[3.4, stage.height * 0.5, 0.7]} />
        <meshStandardMaterial color={theme.tokens.carpet} roughness={0.8} />
      </mesh>

      {/* Four carved pillars */}
      {corners.map(([cx, cz], i) => (
        <group key={i} position={[cx, stage.height, cz]}>
          <mesh position={[0, pH / 2, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, pH, 16]} />
            <meshStandardMaterial color={theme.tokens.accent} metalness={0.55} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[0.52, 0.36, 0.52]} />
            <meshStandardMaterial color={theme.tokens.cloth} roughness={0.5} />
          </mesh>
          {/* Garland rings */}
          {[0.9, 1.8, 2.7, 3.4].map((gy, gi) => (
            <mesh key={gi} position={[0, gy, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.21, 0.065, 8, 16]} />
              <meshStandardMaterial color={theme.tokens.florals[gi % 4]} roughness={0.75} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Draped Canopy Roof */}
      <mesh position={[0, stage.height + pH + 0.18, 0]} castShadow>
        <boxGeometry args={[hw * 2 + 0.9, 0.36, hd * 2 + 0.9]} />
        <meshStandardMaterial color={theme.tokens.primary} roughness={0.55} />
      </mesh>
      <mesh position={[0, stage.height + pH + 0.42, 0]}>
        <coneGeometry args={[hw * 1.15, 1.25, 4]} />
        <meshStandardMaterial color={theme.tokens.primary} roughness={0.6} />
      </mesh>

      {/* Hanging marigold swags along front beam */}
      {[-2.2, -1.1, 0, 1.1, 2.2].map((fx, fi) => (
        <FloralCluster
          key={fi}
          position={[fx, stage.height + pH - 0.12, hd + 0.18]}
          colors={theme.tokens.florals}
          scale={1.45}
        />
      ))}

      {/* Sacred Havan Kund glow in front center */}
      <mesh position={[0, stage.height + 0.12, 0.85]}>
        <boxGeometry args={[0.7, 0.22, 0.7]} />
        <meshStandardMaterial color={theme.tokens.accent} metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, stage.height + 0.32, 0.85]}>
        <coneGeometry args={[0.16, 0.36, 8]} />
        <meshStandardMaterial
          color="#FF9A2E"
          emissive="#FF6A00"
          emissiveIntensity={1.6}
          roughness={0.3}
        />
      </mesh>

      <CoupleThrones y={stage.height} z={-0.1} offset={stage.throneOffset} theme={theme} />
    </group>
  );
}

function FloralArchStage({ venue, theme }: { venue: Venue; theme: Theme }) {
  const { stage } = venue;
  const archRadius = 3.25;
  const flowerCount = 22;

  return (
    <group position={[stage.x, 0, stage.z]}>
      <mesh position={[0, stage.height / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[stage.width, stage.height, stage.depth]} />
        <meshStandardMaterial color={theme.tokens.cloth} roughness={0.6} />
      </mesh>
      <mesh position={[0, stage.height + 0.02, 0]} receiveShadow>
        <boxGeometry args={[stage.width - 0.2, 0.04, stage.depth - 0.2]} />
        <meshStandardMaterial color={theme.tokens.carpet} roughness={0.85} />
      </mesh>

      {/* Arch frame */}
      <mesh position={[0, stage.height + 0.55, -0.95]}>
        <torusGeometry args={[archRadius, 0.14, 12, 48, Math.PI]} />
        <meshStandardMaterial color={theme.tokens.accent} metalness={0.65} roughness={0.3} />
      </mesh>

      {/* Floral clusters hugging the crescent arch */}
      {Array.from({ length: flowerCount }, (_, i) => {
        const a = (i / (flowerCount - 1)) * Math.PI;
        const x = Math.cos(a) * archRadius;
        const y = stage.height + 0.55 + Math.sin(a) * archRadius;
        return (
          <FloralCluster
            key={i}
            position={[x, y, -0.88]}
            colors={theme.tokens.florals}
            scale={1.35 + (i % 2) * 0.28}
          />
        );
      })}

      {/* Soft sheer fabric side wings */}
      {[-3.4, 3.4].map((wx, wi) => (
        <mesh key={wi} position={[wx, stage.height + 1.8, -1.25]}>
          <boxGeometry args={[1.4, 3.6, 0.12]} />
          <meshStandardMaterial
            color={theme.tokens.primary}
            roughness={0.85}
            transparent
            opacity={0.78}
          />
        </mesh>
      ))}

      <CoupleThrones y={stage.height} z={0.15} offset={stage.throneOffset} theme={theme} />
    </group>
  );
}

function DrapeBallroomStage({ venue, theme }: { venue: Venue; theme: Theme }) {
  const { stage } = venue;
  return (
    <group position={[stage.x, 0, stage.z]}>
      <mesh position={[0, stage.height / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[stage.width, stage.height, stage.depth]} />
        <meshStandardMaterial color={theme.tokens.primary} roughness={0.5} />
      </mesh>
      <mesh position={[0, stage.height + 0.02, 0]} receiveShadow>
        <boxGeometry args={[stage.width - 0.18, 0.05, stage.depth - 0.18]} />
        <meshStandardMaterial color={theme.tokens.carpet} roughness={0.75} />
      </mesh>

      {/* Pleated velvet curtain backdrop */}
      {Array.from({ length: 13 }, (_, i) => {
        const x = -stage.width / 2 + 0.6 + ((stage.width - 1.2) * i) / 12;
        return (
          <mesh key={i} position={[x, stage.height + 2.9, -stage.depth / 2 + 0.35]}>
            <cylinderGeometry args={[0.42, 0.48, 5.8, 12]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? theme.tokens.primary : theme.tokens.wall}
              roughness={0.72}
            />
          </mesh>
        );
      })}

      {/* Gold arch backdrop frame */}
      <mesh position={[0, stage.height + 2.6, -stage.depth / 2 + 0.85]}>
        <torusGeometry args={[2.8, 0.1, 10, 42]} />
        <meshStandardMaterial color={theme.tokens.accent} metalness={0.8} roughness={0.22} />
      </mesh>

      {/* Top floral garland */}
      {[-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((fx, fi) => (
        <FloralCluster
          key={fi}
          position={[fx, stage.height + 5.2, -stage.depth / 2 + 0.9]}
          colors={theme.tokens.florals}
          scale={1.45}
        />
      ))}

      <CoupleThrones y={stage.height} z={0.1} offset={stage.throneOffset} theme={theme} />
    </group>
  );
}

function Chandelier({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.2, 8]} />
        <meshStandardMaterial color={color} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <torusGeometry args={[0.85, 0.045, 8, 24]} />
        <meshStandardMaterial color={color} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.35, 0]}>
        <torusGeometry args={[0.5, 0.04, 8, 20]} />
        <meshStandardMaterial color={color} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial color="#FFF6DA" emissive="#FFD580" emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}

export const VenueKit3D: React.FC<VenueKit3DProps> = ({
  venue,
  theme,
  seats,
  selectedSeatId,
  showSilhouettes = true,
  foregroundTableId,
}) => {
  const { hallDims, stage, aisleWidth } = venue;

  const seatsByTable = useMemo(() => {
    const m = new Map<string, Seat[]>();
    for (const s of seats) {
      if (!m.has(s.tableId)) m.set(s.tableId, []);
      m.get(s.tableId)!.push(s);
    }
    return m;
  }, [seats]);

  const stringLights = useMemo(() => {
    if (venue.stageType === 'drape') return [];
    const pts: [number, number, number][] = [];
    for (let z = stage.z + 2; z <= hallDims.length / 2 - 4; z += 4.2) {
      for (let x = -hallDims.width / 2 + 4; x <= hallDims.width / 2 - 4; x += 4.0) {
        const sag = Math.sin(((x + hallDims.width / 2) / hallDims.width) * Math.PI) * 0.65;
        pts.push([x, 5.7 - sag, z]);
      }
    }
    return pts;
  }, [venue.stageType, stage.z, hallDims.length, hallDims.width]);

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[hallDims.width + 8, hallDims.length + 8]} />
        <meshStandardMaterial
          color={venue.stageType === 'arch' ? '#1E2C22' : '#231819'}
          roughness={0.88}
        />
      </mesh>

      {/* Center aisle carpet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 2.5]} receiveShadow>
        <planeGeometry args={[aisleWidth, hallDims.length - 6]} />
        <meshStandardMaterial color={theme.tokens.carpet} roughness={0.82} />
      </mesh>
      {/* Aisle accent borders */}
      {[-aisleWidth / 2, aisleWidth / 2].map((bx, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.02, 2.5]}>
          <planeGeometry args={[0.14, hallDims.length - 6]} />
          <meshStandardMaterial color={theme.tokens.accent} roughness={0.45} metalness={0.5} />
        </mesh>
      ))}

      {/* Back wall behind stage & side perimeter walls */}
      <mesh position={[0, hallDims.height / 2, -hallDims.length / 2]} receiveShadow>
        <boxGeometry args={[hallDims.width + 4, hallDims.height, 0.5]} />
        <meshStandardMaterial color={theme.tokens.wall} roughness={0.92} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (hallDims.width / 2), hallDims.height / 2, 0]}
          receiveShadow
        >
          <boxGeometry args={[0.5, hallDims.height, hallDims.length]} />
          <meshStandardMaterial
            color={theme.tokens.wall}
            roughness={0.92}
            transparent={venue.stageType === 'mandap'}
            opacity={venue.stageType === 'mandap' ? 0.55 : 0.9}
          />
        </mesh>
      ))}

      {/* Stage */}
      {venue.stageType === 'mandap' && <MandapStage venue={venue} theme={theme} />}
      {venue.stageType === 'arch' && <FloralArchStage venue={venue} theme={theme} />}
      {venue.stageType === 'drape' && <DrapeBallroomStage venue={venue} theme={theme} />}

      {/* String lights or Chandeliers */}
      {venue.stageType === 'drape' ? (
        <>
          <Chandelier position={[0, 7.2, -5.5]} color={theme.tokens.accent} />
          <Chandelier position={[-6.8, 7.2, -1.0]} color={theme.tokens.accent} />
          <Chandelier position={[6.8, 7.2, -1.0]} color={theme.tokens.accent} />
          <Chandelier position={[0, 7.2, 5.5]} color={theme.tokens.accent} />
        </>
      ) : (
        stringLights.map((pt, i) => (
          <mesh key={i} position={pt}>
            <sphereGeometry args={[0.075, 8, 8]} />
            <meshBasicMaterial color="#FFE1A0" />
          </mesh>
        ))
      )}

      {/* Pillars (exact same coordinates & radii used by Sightlines raycaster!) */}
      {venue.pillars.map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.height / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[p.radius, p.radius * 1.08, p.height, 16]} />
            <meshStandardMaterial
              color={venue.stageType === 'drape' ? theme.tokens.cloth : '#B99878'}
              roughness={0.72}
            />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[p.radius * 2.5, 0.5, p.radius * 2.5]} />
            <meshStandardMaterial color={theme.tokens.accent} metalness={0.45} roughness={0.4} />
          </mesh>
          <FloralCluster
            position={[0, 2.35, 0]}
            colors={theme.tokens.florals}
            scale={1.1}
          />
        </group>
      ))}

      {/* Speaker stacks (exact same coordinates & radii used by Sightlines raycaster!) */}
      {venue.speakers.map((sp) => (
        <group key={sp.id} position={[sp.x, 0, sp.z]}>
          <mesh position={[0, sp.height / 2, 0]} castShadow>
            <boxGeometry args={[sp.radius * 1.7, sp.height, sp.radius * 1.4]} />
            <meshStandardMaterial color="#18181B" roughness={0.78} metalness={0.2} />
          </mesh>
          {[0.6, 1.3, 1.95].map((wy, wi) => (
            <mesh key={wi} position={[0, wy, sp.radius * 0.71]}>
              <ringGeometry args={[0.14, 0.24, 16]} />
              <meshStandardMaterial color="#3F3F46" metalness={0.4} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Patio / Tower / Radiant Heaters */}
      {venue.heaters.map((h) => (
        <group key={h.id} position={[h.x, 0, h.z]}>
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.14, 2.2, 12]} />
            <meshStandardMaterial color="#4A423C" metalness={0.7} roughness={0.35} />
          </mesh>
          {/* Glowing heater element */}
          <mesh position={[0, 1.98, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.42, 12]} />
            <meshStandardMaterial
              color="#FFB04D"
              emissive="#FF6B1A"
              emissiveIntensity={2.0}
            />
          </mesh>
          {/* Umbrella cap */}
          <mesh position={[0, 2.3, 0]}>
            <coneGeometry args={[0.52, 0.22, 16]} />
            <meshStandardMaterial color="#3B3530" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Tables, Ivory Cloths, Centrepieces, Foreground Plates & Seated Silhouettes */}
      {venue.tables.map((t) => {
        const isForeground = foregroundTableId === t.id;
        const tSeats = seatsByTable.get(t.id) ?? [];
        const isRound = t.shape === 'round';
        return (
          <group key={t.id} position={[t.x, 0, t.z]}>
            {/* Table base */}
            <mesh position={[0, 0.36, 0]}>
              <cylinderGeometry args={[0.35, 0.45, 0.72, 12]} />
              <meshStandardMaterial color="#2E2622" roughness={0.8} />
            </mesh>
            {/* Tablecloth (always ivory per colour story rules!) */}
            {isRound ? (
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[t.radius, t.radius + 0.08, 0.68, 28]} />
                <meshStandardMaterial color={theme.tokens.cloth} roughness={0.72} />
              </mesh>
            ) : (
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <boxGeometry args={[t.length ?? 3.4, 0.68, t.radius * 2]} />
                <meshStandardMaterial color={theme.tokens.cloth} roughness={0.72} />
              </mesh>
            )}
            {/* Primary cloth runner */}
            <mesh position={[0, 0.768, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[isRound ? t.radius * 1.9 : (t.length ?? 3.4) * 0.94, 0.34]} />
              <meshStandardMaterial color={theme.tokens.primary} roughness={0.65} />
            </mesh>

            {/* Centrepiece (tall vase if t.tallCentrepiece -> matches sightline blocker!) */}
            {t.tallCentrepiece ? (
              <group position={[0, 0.76, 0]}>
                <mesh position={[0, 0.46, 0]}>
                  <cylinderGeometry args={[0.08, 0.14, 0.92, 12]} />
                  <meshStandardMaterial color={theme.tokens.accent} metalness={0.75} roughness={0.25} />
                </mesh>
                <FloralCluster position={[0, 0.92, 0]} colors={theme.tokens.florals} scale={1.75} />
              </group>
            ) : (
              <group position={[0, 0.76, 0]}>
                <mesh position={[0, 0.08, 0]}>
                  <cylinderGeometry args={[0.14, 0.1, 0.16, 12]} />
                  <meshStandardMaterial color={theme.tokens.accent} metalness={0.7} roughness={0.25} />
                </mesh>
                <FloralCluster position={[0, 0.16, 0]} colors={theme.tokens.florals} scale={isForeground ? 0.92 : 0.85} />
                {/* Tea light candle */}
                <mesh position={[0.24, 0.03, 0.12]}>
                  <cylinderGeometry args={[0.035, 0.035, 0.05, 8]} />
                  <meshStandardMaterial color="#FFE9B5" emissive="#FFA82E" emissiveIntensity={1.6} />
                </mesh>
              </group>
            )}

            {/* Extra foreground tableware on viewer's own table! */}
            {isForeground &&
              tSeats.map((s) => {
                const lx = (s.x - t.x) * 0.62;
                const lz = (s.z - t.z) * 0.62;
                return (
                  <group key={`fg-${s.id}`} position={[lx, 0.77, lz]}>
                    {/* Gold charger plate */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]}>
                      <circleGeometry args={[0.155, 20]} />
                      <meshStandardMaterial color={theme.tokens.accent} metalness={0.68} roughness={0.3} />
                    </mesh>
                    {/* Ivory dinner plate */}
                    <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                      <circleGeometry args={[0.12, 20]} />
                      <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
                    </mesh>
                    {/* Crystal glass */}
                    <mesh position={[0.13, 0.065, -0.04]}>
                      <cylinderGeometry args={[0.032, 0.025, 0.12, 12]} />
                      <meshStandardMaterial color="#E6F3FF" transparent opacity={0.55} roughness={0.12} metalness={0.1} />
                    </mesh>
                  </group>
                );
              })}

            {/* Chairs + optional seated silhouettes */}
            {tSeats.map((s, si) => {
              const cx = s.x - t.x;
              const cz = s.z - t.z;
              const isSelected = s.id === selectedSeatId;
              // Don't render the camera's own guest head right inside the lens
              const hideHead = isSelected;
              const showPerson = showSilhouettes && !hideHead && Boolean(s.guestId);
              return (
                <group key={s.id} position={[cx, 0, cz]} rotation={[0, s.facingAngle, 0]}>
                  {/* Chair seat */}
                  <mesh position={[0, 0.44, 0]}>
                    <boxGeometry args={[0.42, 0.06, 0.42]} />
                    <meshStandardMaterial
                      color={isSelected ? theme.tokens.accent : theme.tokens.primary}
                      roughness={0.65}
                    />
                  </mesh>
                  {/* Chair back */}
                  <mesh position={[0, 0.78, -0.18]}>
                    <boxGeometry args={[0.4, 0.64, 0.05]} />
                    <meshStandardMaterial
                      color={isSelected ? theme.tokens.accent : '#5B4635'}
                      metalness={0.35}
                      roughness={0.45}
                    />
                  </mesh>
                  {showPerson && (
                    <group position={[0, 0.47, 0.02]}>
                      <mesh position={[0, 0.28, 0]}>
                        <cylinderGeometry args={[0.15, 0.21, 0.48, 10]} />
                        <meshStandardMaterial
                          color={SILHOUETTE_COLORS[(t.number + si) % SILHOUETTE_COLORS.length]}
                          roughness={0.78}
                        />
                      </mesh>
                      <mesh position={[0, 0.64, 0]}>
                        <sphereGeometry args={[0.115, 10, 10]} />
                        <meshStandardMaterial color="#3A2821" roughness={0.85} />
                      </mesh>
                    </group>
                  )}
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};
