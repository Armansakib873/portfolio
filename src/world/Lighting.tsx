/** Cool ambient fill + a cyan point light at the core that glows on the floor. */
export function Lighting() {
  return (
    <>
      <hemisphereLight args={['#2a4a66', '#05080f', 0.6]} />
      <pointLight position={[0, 4, 0]} color="#4debff" intensity={60} distance={40} decay={2} />
      <directionalLight position={[20, 30, 10]} intensity={0.4} color="#9fc4e0" />
    </>
  );
}
