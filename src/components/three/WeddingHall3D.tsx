import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import type { PlatformGuest, PlatformTable, TableZone, VenueStage, WeddingRecord } from '../../store/usePlatformStore';

export const ZONE_COLORS: Record<TableZone, { cloth: string; accent: string; label: string; badge: string }> = {
  family: { cloth: '#3B82F6', accent: '#DBEAFE', label: 'Family Tables', badge: 'bg-blue-500' },
  grandparents: { cloth: '#31A66B', accent: '#D1FAE5', label: 'Grandparents (Warm Zone)', badge: 'bg-[#31A66B]' },
  wheelchair: { cloth: '#F59E0B', accent: '#FEF3C7', label: 'Wheelchair Accessible', badge: 'bg-amber-500' },
  restricted: { cloth: '#783CEB', accent: '#E9D9FF', label: 'Separated Uncles', badge: 'bg-[#783CEB]' },
  vip: { cloth: '#D9B66F', accent: '#FFF3D1', label: 'VIP Near Stage', badge: 'bg-[#D9B66F]' },
};

function StageMesh({ stage }: { stage: VenueStage }) {
  const isMain = stage.kind === 'mandap';
  const isDoor = stage.kind === 'entrance' || stage.kind === 'exit';
  if (isDoor) {
    return (
      <group position={[stage.x, 0.03, stage.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[stage.width, stage.depth]} />
          <meshStandardMaterial color={stage.kind === 'entrance' ? '#D9B66F' : '#9CA3AF'} roughness={0.6} />
        </mesh>
      </group>
    );
  }
  const color = stage.kind === 'haldi' ? '#FBBF24' : stage.kind === 'reception' ? '#9333EA' : '#FFF8F0';
  const h = isMain ? 0.65 : 0.45;
  return (
    <group position={[stage.x, 0, stage.z]}>
      {/* Platform */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[stage.width, h, stage.depth]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {/* Gold trim */}
      <mesh position={[0, h - 0.05, stage.depth / 2 + 0.03]}>
        <boxGeometry args={[stage.width, 0.1, 0.06]} />
        <meshStandardMaterial color="#D9B66F" metalness={0.72} roughness={0.25} />
      </mesh>
      {/* Mandap Pillars & Floral Canopy */}
      {isMain && (
        <group>
          {[
            [-3.4, -1.6],
            [3.4, -1.6],
            [-3.4, 1.6],
            [3.4, 1.6],
          ].map(([px, pz], i) => (
            <group key={i} position={[px, h, pz]}>
              <mesh position={[0, 2.0, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.18, 4.0, 12]} />
                <meshStandardMaterial color="#E6C37B" metalness={0.55} roughness={0.32} />
              </mesh>
              <mesh position={[0, 3.6, 0]}>
                <sphereGeometry args={[0.38, 12, 12]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#F4A6B8' : '#FFD166'} roughness={0.75} />
              </mesh>
            </group>
          ))}
          {/* Draped Canopy */}
          <mesh position={[0, h + 4.1, 0]} castShadow>
            <boxGeometry args={[7.8, 0.32, 4.2]} />
            <meshStandardMaterial color="#FFF4E6" roughness={0.65} />
          </mesh>
          {/* Twin Couple Thrones */}
          {[-1.1, 1.1].map((tx, ti) => (
            <group key={ti} position={[tx, h, -0.3]}>
              <mesh position={[0, 0.35, 0]}>
                <boxGeometry args={[0.95, 0.7, 0.75]} />
                <meshStandardMaterial color="#FFF8F0" roughness={0.5} />
              </mesh>
              <mesh position={[0, 1.0, -0.3]}>
                <boxGeometry args={[1.0, 1.3, 0.15]} />
                <meshStandardMaterial color="#D9B66F" metalness={0.65} roughness={0.28} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

interface WeddingHall3DProps {
  wedding: WeddingRecord;
  selectedTableId?: string | null;
  onSelectTable?: (table: PlatformTable) => void;
  showLabels?: boolean;
  showGuests?: boolean;
  compact?: boolean;
}

export const WeddingHall3D: React.FC<WeddingHall3DProps> = ({
  wedding,
  selectedTableId,
  onSelectTable,
  showLabels = false,
  showGuests = true,
  compact = false,
}) => {
  const guestsByTable = useMemo(() => {
    const m = new Map<string, PlatformGuest[]>();
    for (const g of wedding.guests) {
      if (!g.tableId || g.rsvpStatus !== 'Confirmed') continue;
      if (!m.has(g.tableId)) m.set(g.tableId, []);
      m.get(g.tableId)!.push(g);
    }
    return m;
  }, [wedding.guests]);

  return (
    <div className="h-full w-full overflow-hidden rounded-[22px] bg-[#F8EDE2]">
      <Canvas
        shadows
        dpr={[1, 1.6]}
        camera={{
          fov: compact ? 42 : 40,
          near: 0.4,
          far: 120,
          position: compact ? [0, 19, 25] : [0, 22, 28],
        }}
      >
        <color attach="background" args={['#F5E6D6']} />
        <fog attach="fog" args={['#F5E6D6', 36, 85]} />
        <ambientLight intensity={0.82} color="#FFF7EC" />
        <hemisphereLight args={['#FFF7EC', '#D6B89C', 0.5]} />
        <directionalLight
          position={[14, 26, 16]}
          intensity={1.05}
          color="#FFEAC7"
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[0, 7, -11]} intensity={22} distance={30} color="#FFD799" />

        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          maxPolarAngle={Math.PI * 0.46}
          minDistance={11}
          maxDistance={46}
          target={[0, 0.8, -1.5]}
        />

        {/* Polished Warm Cream Marble Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[wedding.hallWidth + 10, wedding.hallLength + 10]} />
          <meshStandardMaterial color="#F7EFE4" roughness={0.55} metalness={0.06} />
        </mesh>

        {/* Walls */}
        <mesh position={[0, 4.2, -wedding.hallLength / 2]}>
          <boxGeometry args={[wedding.hallWidth + 4, 8.4, 0.4]} />
          <meshStandardMaterial color="#EEDCC8" roughness={0.82} />
        </mesh>

        {/* Signature Red Aisle Carpet */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 2.5]} receiveShadow>
          <planeGeometry args={[2.8, wedding.hallLength - 9]} />
          <meshStandardMaterial color="#DC2626" roughness={0.85} />
        </mesh>
        {[-1.45, 1.45].map((bx, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.025, 2.5]}>
            <planeGeometry args={[0.12, wedding.hallLength - 9]} />
            <meshStandardMaterial color="#D9B66F" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}

        {/* Stages */}
        {wedding.stages.map((st) => (
          <StageMesh key={st.id} stage={st} />
        ))}

        {/* Potted Plants flanking aisle */}
        {[-15.2, 15.2].map((px) =>
          [-6, 3, 12].map((pz) => (
            <group key={`plant-${px}-${pz}`} position={[px, 0, pz]}>
              <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[0.35, 0.25, 0.7, 10]} />
                <meshStandardMaterial color="#D9B66F" roughness={0.5} />
              </mesh>
              <mesh position={[0, 1.1, 0]}>
                <sphereGeometry args={[0.68, 12, 12]} />
                <meshStandardMaterial color="#4D8B55" roughness={0.8} />
              </mesh>
            </group>
          ))
        )}

        {/* Dining Tables from LIVE wedding state */}
        {wedding.tables.map((t) => {
          const zc = ZONE_COLORS[t.zone] ?? ZONE_COLORS.family;
          const occ = guestsByTable.get(t.tableId) ?? [];
          const isSelected = selectedTableId === t.tableId;
          return (
            <group
              key={t.tableId}
              position={[t.x, 0, t.z]}
              rotation={[0, (t.rotation * Math.PI) / 180, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectTable?.(t);
              }}
            >
              {/* Selection glow ring */}
              {isSelected && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
                  <ringGeometry args={[1.45, 1.72, 32]} />
                  <meshBasicMaterial color="#783CEB" />
                </mesh>
              )}

              {/* Tablecloth (Ivory with colored center overlay matching reference!) */}
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[1.08, 1.14, 0.7, 24]} />
                <meshStandardMaterial color="#FFFDF9" roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.78, 0]} castShadow>
                <cylinderGeometry args={[0.72, 0.72, 0.03, 20]} />
                <meshStandardMaterial color={zc.cloth} roughness={0.52} />
              </mesh>
              {/* Floral centrepiece */}
              <mesh position={[0, 0.94, 0]}>
                <dodecahedronGeometry args={[0.24, 1]} />
                <meshStandardMaterial color={zc.accent} roughness={0.65} />
              </mesh>

              {/* Chairs & Occupied Guest Markers */}
              {Array.from({ length: t.capacity }, (_, i) => {
                const ang = (i / t.capacity) * Math.PI * 2;
                const cx = Math.cos(ang) * 1.42;
                const cz = Math.sin(ang) * 1.42;
                const occupied = i < occ.length;
                return (
                  <group key={i} position={[cx, 0, cz]}>
                    <mesh position={[0, 0.36, 0]}>
                      <cylinderGeometry args={[0.18, 0.16, 0.42, 8]} />
                      <meshStandardMaterial color="#D9B66F" metalness={0.5} roughness={0.35} />
                    </mesh>
                    {showGuests && occupied && (
                      <mesh position={[0, 0.72, 0]}>
                        <sphereGeometry args={[0.17, 10, 10]} />
                        <meshStandardMaterial color={zc.cloth} roughness={0.45} />
                      </mesh>
                    )}
                  </group>
                );
              })}

              {/* Optional table labels */}
              {showLabels && (
                <Html position={[0, 1.65, 0]} center distanceFactor={28}>
                  <div className="pointer-events-none whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#21152E] shadow-md ring-1 ring-purple-200">
                    T{t.number} · {occ.length}/{t.capacity}
                  </div>
                </Html>
              )}
            </group>
          );
        })}
      </Canvas>
    </div>
  );
};
