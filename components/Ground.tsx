"use client";

import { useXRSession } from "./XRSessionContext";

export function Ground() {
  const { isAR } = useXRSession();
  if (isAR) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial
        color="#05030c"
        roughness={1}
        metalness={0}
        opacity={0.95}
        transparent
      />
    </mesh>
  );
}
