"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { ARButton } from "three/examples/jsm/webxr/ARButton.js";

export function ARButtonPortal() {
  const { gl } = useThree();
  const slotRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    slotRef.current = document.getElementById("ar-button-slot");
    if (!slotRef.current) return;
    const button = ARButton.createButton(gl, {
      requiredFeatures: ["local-floor"],
      optionalFeatures: ["dom-overlay", "hand-tracking"],
      domOverlay: { root: document.body },
    });
    button.id = "webxr-ar-button";
    button.textContent = "Enter AR";
    slotRef.current.appendChild(button);
    return () => {
      button.remove();
    };
  }, [gl]);

  return null;
}


