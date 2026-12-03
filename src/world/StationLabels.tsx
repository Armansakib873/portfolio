/**
 * 3D-anchored HUD: a floating label over each station platform (click to fly
 * there) and bracket corners framing the active station's hero object.
 * Real DOM via drei <Html>. Decorative duplicates of the HUD nav, so they are
 * hidden from assistive tech and skipped by Tab.
 */
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Vector3 } from 'three';
import { navigateTo } from '../app/router';
import { useWorld } from '../state/useWorld';
import { STATIONS, STATION_IDS, type StationId } from './layout';

/**
 * Labels further than this from the camera are hidden: from the hub that
 * keeps the near stations' labels and drops the one behind the core; at an
 * outer station only its own label remains (the HUD nav covers the rest).
 */
const MAX_LABEL_DISTANCE = 40;
const anchor = new Vector3();

/**
 * Label anchor: on the platform rim, front-left as seen from the station's
 * camera, so it never collides with the hero object or the bottom HUD.
 */
function labelAnchor(id: StationId): [number, number, number] {
  const [x, , z] = STATIONS[id].position;
  const len = Math.hypot(x, z) || 1;
  const dx = x / len; // outward, toward the station camera
  const dz = z / len;
  // Camera-left is the outward direction rotated +90° around Y.
  return [x + dx * 3 - dz * 5.4, 1.2, z + dz * 3 + dx * 5.4];
}

function Label({ id, faded }: { id: StationId; faded: boolean }) {
  const st = STATIONS[id];
  const pos = labelAnchor(id);
  const el = useRef<HTMLButtonElement>(null);

  useFrame(({ camera }) => {
    if (!el.current) return;
    anchor.set(...pos);
    const far = camera.position.distanceTo(anchor) > MAX_LABEL_DISTANCE;
    el.current.classList.toggle('far', far);
  });

  return (
    <Html position={pos} center distanceFactor={6} zIndexRange={[5, 0]}>
      <button
        ref={el}
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => navigateTo(st.path)}
        className={`station-label ${faded ? 'faded' : ''}`}
        style={{ ['--accent' as string]: st.accent }}
      >
        <span className="code">{st.code}</span>
        <span className="name">{st.label}</span>
      </button>
    </Html>
  );
}

function Brackets({ id }: { id: StationId }) {
  const [x, , z] = STATIONS[id].position;
  return (
    <Html position={[x, 4.2, z]} center distanceFactor={16} zIndexRange={[4, 0]}>
      <div className="focus-brackets" aria-hidden="true" />
    </Html>
  );
}

export function StationLabels() {
  const mode = useWorld((s) => s.state.mode);
  const station = useWorld((s) => s.state.station);
  const transit = mode === 'transit';
  const outer = STATION_IDS.filter((id) => id !== 'core');
  // Mount after ENTER, not with the canvas: on the canvas's first commit the
  // first drei <Html> instance never attaches its element (empty group ref),
  // so one label went missing. Labels are hidden during boot anyway.
  if (mode === 'boot') return null;
  return (
    <>
      {outer.map((id) => (
        <Label key={id} id={id} faded={transit} />
      ))}
      {mode === 'idle' && station !== 'core' && <Brackets id={station} />}
    </>
  );
}
