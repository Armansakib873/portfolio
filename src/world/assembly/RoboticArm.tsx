/**
 * Procedural robotic arm (plan 6.3): turntable base, yaw yoke, upper arm,
 * forearm and an emissive tool tip. Joints follow analytic IK through
 * critically damped, speed-limited springs, so motion reads as servo-driven.
 * The tool tip feeds the particle build (writes assemblyBus.emitters[index])
 * and shows a flickering beam to the print line while building.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Quaternion, Vector3, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { angleDelta, solveArm, type ArmDims } from '../../lib/ik';
import { springStep, type Spring } from '../../lib/springs';
import { assemblyBus } from './bus';

const ARM_DIMS: ArmDims = { shoulderHeight: 0.9, upper: 3.2, fore: 3 };
const OMEGA = 7;
const MAX_SPEED = 2.6; // rad/s

const target = new Vector3();
const dir = new Vector3();
const print = new Vector3();
const beamDir = new Vector3();
const Y = new Vector3(0, 1, 0);
const q = new Quaternion();

interface Props {
  index: number;
  base: [number, number, number];
}

export function RoboticArm({ index, base }: Props) {
  const yaw = useRef<Group>(null);
  const shoulder = useRef<Group>(null);
  const elbow = useRef<Group>(null);
  const tip = useRef<Mesh>(null);
  const beam = useRef<Mesh>(null);
  const beamMat = useRef<MeshBasicMaterial>(null);
  const joints = useRef<Record<'yaw' | 'shoulder' | 'elbow', Spring>>({
    yaw: { x: 0, v: 0 },
    shoulder: { x: 1.2, v: 0 },
    elbow: { x: 2, v: 0 },
  });

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const bus = assemblyBus;
    const c = bus.center;
    // Horizontal direction from the object toward this arm.
    dir.set(base[0] - c.x, 0, base[2] - c.z).normalize();
    const working = bus.phase === 'reach' || bus.phase === 'build';

    if (working) {
      // Sweep side to side around the object at the current print height.
      dir.applyAxisAngle(Y, Math.sin(t * 1.7 + index * 2.1) * 0.45);
      const y = c.y - bus.halfHeight + bus.build * bus.halfHeight * 2;
      target
        .copy(c)
        .addScaledVector(dir, bus.radius + 0.5)
        .setY(y + 0.3);
      print
        .copy(c)
        .addScaledVector(dir, bus.radius * 0.75)
        .setY(y);
    } else {
      // Rest: folded up beside the base, breathing slightly.
      target
        .set(base[0], base[1], base[2])
        .addScaledVector(dir, -1.4)
        .setY(base[1] + 2.7 + Math.sin(t * 0.8 + index) * 0.15);
    }

    const pose = solveArm(ARM_DIMS, target.x - base[0], target.y - base[1], target.z - base[2]);
    const j = joints.current;
    const step = Math.min(dt, 1 / 30);
    // Yaw: spring toward the shortest-path angle so it never spins the long way round.
    springStep(j.yaw, j.yaw.x + angleDelta(j.yaw.x, pose.yaw), OMEGA, step, MAX_SPEED);
    springStep(j.shoulder, pose.shoulder, OMEGA, step, MAX_SPEED);
    springStep(j.elbow, pose.elbow, OMEGA, step, MAX_SPEED);
    bus.servo[index] = Math.abs(j.yaw.v) + Math.abs(j.shoulder.v) + Math.abs(j.elbow.v);
    if (yaw.current) yaw.current.rotation.y = j.yaw.x;
    if (shoulder.current) shoulder.current.rotation.z = j.shoulder.x;
    if (elbow.current) elbow.current.rotation.z = -j.elbow.x;

    const emitter = bus.emitters[index];
    if (tip.current && emitter) tip.current.getWorldPosition(emitter);

    // Beam from the tool tip to the print line.
    const b = beam.current;
    if (!b || !beamMat.current || !emitter) return;
    b.visible = bus.phase === 'build';
    if (!b.visible) return;
    beamDir.subVectors(print, emitter);
    const len = beamDir.length();
    b.position.copy(emitter).addScaledVector(beamDir, 0.5);
    b.quaternion.copy(q.setFromUnitVectors(Y, beamDir.normalize()));
    b.scale.set(1, len, 1);
    beamMat.current.opacity = 0.55 + Math.sin(t * 40 + index * 3) * 0.25;
  });

  // Lighter brushed metal so the arms read against the dark hall; accent
  // strips (emissive > 1) give each segment a lit edge that blooms.
  const metal = { color: '#56657a', metalness: 0.55, roughness: 0.4 } as const;
  const joint = {
    color: '#ffb347',
    metalness: 0.5,
    roughness: 0.4,
    emissive: '#ffb347',
    emissiveIntensity: 0.35,
  } as const;
  const strip = (
    <meshStandardMaterial
      color="#000"
      emissive="#4debff"
      emissiveIntensity={1.6}
      toneMapped={false}
    />
  );
  const { upper: L1, fore: L2, shoulderHeight: H } = ARM_DIMS;

  return (
    <>
      <group position={base}>
        <mesh position-y={0.15}>
          <cylinderGeometry args={[0.75, 0.85, 0.3, 24]} />
          <meshStandardMaterial {...metal} />
        </mesh>
        <group ref={yaw}>
          <mesh position-y={0.5}>
            <boxGeometry args={[0.6, 0.6, 0.5]} />
            <meshStandardMaterial {...metal} />
          </mesh>
          <group ref={shoulder} position-y={H}>
            <mesh>
              <sphereGeometry args={[0.3, 16, 12]} />
              <meshStandardMaterial {...joint} />
            </mesh>
            <mesh position-x={L1 / 2}>
              <boxGeometry args={[L1, 0.3, 0.34]} />
              <meshStandardMaterial {...metal} />
            </mesh>
            <mesh position={[L1 / 2, 0.16, 0]}>
              <boxGeometry args={[L1 * 0.8, 0.03, 0.08]} />
              {strip}
            </mesh>
            <group ref={elbow} position-x={L1}>
              <mesh>
                <sphereGeometry args={[0.24, 16, 12]} />
                <meshStandardMaterial {...joint} />
              </mesh>
              <mesh position-x={L2 / 2}>
                <boxGeometry args={[L2, 0.22, 0.26]} />
                <meshStandardMaterial {...metal} />
              </mesh>
              <mesh position={[L2 / 2, 0.12, 0]}>
                <boxGeometry args={[L2 * 0.8, 0.025, 0.07]} />
                {strip}
              </mesh>
              <mesh ref={tip} position-x={L2}>
                <sphereGeometry args={[0.13, 12, 10]} />
                <meshStandardMaterial
                  color="#000"
                  emissive="#4debff"
                  emissiveIntensity={3}
                  toneMapped={false}
                />
              </mesh>
            </group>
          </group>
        </group>
      </group>
      {/* World-space beam (not parented to the arm). */}
      <mesh ref={beam} visible={false}>
        <cylinderGeometry args={[0.025, 0.06, 1, 8, 1, true]} />
        <meshBasicMaterial
          ref={beamMat}
          color="#9ff6ff"
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
