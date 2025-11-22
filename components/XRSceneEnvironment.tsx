"use client";

import { useXRSession } from "./XRSessionContext";

export function XRSceneEnvironment() {
  const { isAR } = useXRSession();
  if (isAR) {
    return null;
  }
  return (
    <>
      <color attach="background" args={["#030014"]} />
      <fog attach="fog" args={["#030014", 18, 65]} />
    </>
  );
}


