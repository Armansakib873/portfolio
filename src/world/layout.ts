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

/** Camera sits outside the ring looking back toward the station, core in the background. */
function stationCamera(x: number, z: number): Waypoint {
  const len = Math.hypot(x, z) || 1;
  const dx = x / len;
  const dz = z / len;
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
