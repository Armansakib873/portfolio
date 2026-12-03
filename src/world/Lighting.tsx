/** Cool ambient fill. The core carries its own (pulsing) point light. */
export function Lighting() {
  return (
    <>
      <hemisphereLight args={['#2a4a66', '#05080f', 0.6]} />
      <directionalLight position={[20, 30, 10]} intensity={0.4} color="#9fc4e0" />
    </>
  );
}
