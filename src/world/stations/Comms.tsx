/**
 * COMMS (contact): a transmitter pedestal; the selected channel's icon is
 * formed from particles above it. ←/→ (or ‹ ›) switches channel; TRANSMIT in
 * the HUD opens the link (mailto for email). Icons are original and generic:
 * envelope, code brackets, network graph.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Mesh } from 'three';
import { channels, type Channel } from '../../content/contact';
import { HeroHover } from '../HeroHover';
import { Stage } from '../Stage';
import { STATIONS, type Vec3 } from '../layout';
import type { ShapeRequest } from '../particles/SwarmRuntime';
import { rasterizeCanvas, rasterizeText, type Raster } from '../particles/targets/raster';
import { useStationItems } from '../stationItems';
import { useStationHero } from '../useStationHero';

const [CX, , CZ] = STATIONS.comms.position;
const CENTER: Vec3 = [CX, 4.8, CZ];

function envelope(): Raster {
  return rasterizeCanvas(420, 300, 4.6, (ctx, w, h) => {
    ctx.lineWidth = 22;
    ctx.lineJoin = 'round';
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.beginPath();
    ctx.moveTo(26, 30);
    ctx.lineTo(w / 2, h * 0.62);
    ctx.lineTo(w - 26, 30);
    ctx.stroke();
  });
}

function network(): Raster {
  return rasterizeCanvas(400, 360, 4.4, (ctx) => {
    const nodes: [number, number][] = [
      [200, 60],
      [70, 290],
      [330, 290],
      [200, 200],
    ];
    ctx.lineWidth = 16;
    for (const [a, b] of [
      [0, 3],
      [1, 3],
      [2, 3],
      [0, 1],
      [0, 2],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(...nodes[a]!);
      ctx.lineTo(...nodes[b]!);
      ctx.stroke();
    }
    for (const [x, y] of nodes) {
      ctx.beginPath();
      ctx.arc(x, y, 38, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

async function channelShape(i: number): Promise<ShapeRequest> {
  const c: Channel = channels[i] ?? channels[0]!;
  const raster =
    c.icon === 'mail'
      ? envelope()
      : c.icon === 'network'
        ? network()
        : await rasterizeText('</>', 5, '600 260px Orbitron');
  return {
    key: `comms:${c.id}`,
    spec: { kind: 'points2d', points: raster.points, pixel: raster.pixel, depth: 0.6 },
    offset: CENTER,
  };
}

function Pedestal() {
  const ring = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.z += dt * 0.8;
  });
  return (
    <group position={[CX, 0, CZ]}>
      <mesh position-y={1.2}>
        <cylinderGeometry args={[0.9, 1.4, 1.8, 24]} />
        <meshStandardMaterial color="#3b4758" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Transmitter dish ring, slowly turning. */}
      <mesh ref={ring} position-y={2.2} rotation-x={-Math.PI / 2}>
        <torusGeometry args={[1.05, 0.05, 8, 48, Math.PI * 1.6]} />
        <meshBasicMaterial color="#ff8a5b" toneMapped={false} />
      </mesh>
      <mesh position-y={2.15}>
        <sphereGeometry args={[0.22, 16, 12]} />
        <meshStandardMaterial
          color="#000"
          emissive="#ff8a5b"
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function Comms() {
  const index = useStationItems((s) => s.index.comms);
  useStationHero('comms', index, channelShape);
  return (
    <>
      <Stage station="comms">
        <Pedestal />
      </Stage>
      <HeroHover station="comms" position={CENTER} radius={2.6} />
    </>
  );
}
