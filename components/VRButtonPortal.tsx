"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { VRButton } from "three/examples/jsm/webxr/VRButton.js";

export function VRButtonPortal() {
  const { gl } = useThree();
  const slotRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    slotRef.current = document.getElementById("vr-button-slot");
    if (!slotRef.current) return;
    const button = VRButton.createButton(gl, {
      requiredFeatures: ["local-floor"],
      optionalFeatures: ["hand-tracking", "layers"],
    });
    button.id = "webxr-enter-button";
    slotRef.current.appendChild(button);
    return () => {
      button.remove();
    };
  }, [gl]);

  return null;
}

