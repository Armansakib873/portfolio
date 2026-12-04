/**
 * World layout: single source of truth for station positions and camera
 * waypoints. Stations sit on a ring around the core so the core stays in view.
 * No three.js imports here: this file is also used by the SSR content layer.
 */

export type Vec3 = readonly [number, number, number];

export const STATION_IDS = ['core', 'assembly', 'schematics', 'archive', 'comms'] as const;
export type StationId = (typeof STATION_IDS)[number];

export interface Waypoint {
  position: Vec3;
  lookAt: Vec3;
  fov: number;
}

export interface StationDef {
  id: StationId;
  label: string;
  code: string;
  path: string;
  /** Short nav label for the content layer and HUD. */
  navLabel: string;
  position: Vec3;
  accent: string;
  camera: Waypoint;
}

const RING = 30;

/**
 * Camera sits outside the ring looking back at the station, swung ~34° to the
 * side so the core is not directly behind the station's object (it read as a
 * second, competing glow in the background).
 */
export const CAM_SWING = 0.6;
function stationCamera(x: number, z: number): Waypoint {
  const len = Math.hypot(x, z) || 1;
  const ox = x / len;
  const oz = z / len;
  const dx = ox * Math.cos(CAM_SWING) - oz * Math.sin(CAM_SWING);
  const dz = ox * Math.sin(CAM_SWING) + oz * Math.cos(CAM_SWING);
  return {
    position: [x + dx * 14, 6, z + dz * 14],
    lookAt: [x - dx * 2, 1.5, z - dz * 2],
    fov: 45,
  };
}

export const STATIONS: Record<StationId, StationDef> = {
  core: {
    id: 'core',
    label: 'CORE HALL',
    code: 'STN_01',
    path: '/',
    navLabel: 'Home',
    position: [0, 0, 0],
    accent: '#4DEBFF',
    camera: { position: [0, 5, 18], lookAt: [0, 2.5, 0], fov: 45 },
  },
  assembly: {
    id: 'assembly',
    label: 'ASSEMBLY LINE',
    code: 'STN_02',
    path: '/assembly',
    navLabel: 'Projects',
    position: [RING, 0, 0],
    accent: '#FFB347',
    camera: stationCamera(RING, 0),
  },
  schematics: {
    id: 'schematics',
    label: 'SCHEMATICS',
    code: 'STN_03',
    path: '/skills',
    navLabel: 'Skills',
    position: [0, 0, -RING],
    accent: '#4DEBFF',
    camera: stationCamera(0, -RING),
  },
  archive: {
    id: 'archive',
    label: 'ARCHIVE',
    code: 'STN_04',
    path: '/about',
    navLabel: 'About',
    position: [-RING, 0, 0],
    accent: '#7CF0C8',
    camera: stationCamera(-RING, 0),
  },
  comms: {
    id: 'comms',
    label: 'COMMS',
    code: 'STN_05',
    path: '/contact',
    navLabel: 'Contact',
    position: [0, 0, RING],
    accent: '#FF8A5B',
    camera: stationCamera(0, RING),
  },
};

/**
 * Close-up for a project detail: the camera pushes in on the station's hero
 * object and aims to its right, so the object sits in the left part of the
 * screen and the detail panel (right side) doesn't cover it.
 */
export function detailCamera(id: StationId, heroY = 4.2): Waypoint {
  const [x, , z] = STATIONS[id].position;
  const len = Math.hypot(x, z) || 1;
  const ox = x / len; // outward, toward the station camera
  const oz = z / len;
  // Camera-right when looking inward (forward = −outward): (oz, 0, −ox).
  const rx = oz;
  const rz = -ox;
  const lookAt: Vec3 = [x + rx * 2.4, heroY, z + rz * 2.4];
  return {
    position: [lookAt[0] + ox * 9, heroY + 1.2, lookAt[2] + oz * 9],
    lookAt,
    fov: 45,
  };
}

/**
 * Y-rotation that turns a shape's local +Z (the face of text and icons)
 * toward the station's camera. three's rotation.y = θ maps +Z to (sin θ, 0, cos θ).
 */
export function stationFacing(id: StationId): number {
  const [sx, , sz] = STATIONS[id].position;
  const [cx, , cz] = STATIONS[id].camera.position;
  return Math.atan2(cx - sx, cz - sz);
}
