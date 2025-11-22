"use client";

import { Environment } from "@react-three/drei";
import { useXRSession } from "./XRSessionContext";

export function SceneLighting() {
  const { isAR } = useXRSession();
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight
        castShadow
        position={[6, 8, 2]}
        intensity={0.4}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <spotLight
        position={[-4, 6, 5]}
        angle={0.6}
        penumbra={0.6}
        intensity={10.1}
        color={"#b2c5ff"}
      />
      {!isAR && <Environment preset="sunset" />}
    </>
  );
}
