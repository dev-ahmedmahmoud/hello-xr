"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { XRHandModelFactory } from "three/examples/jsm/webxr/XRHandModelFactory.js";

export function AvatarHands() {
  const { gl, scene } = useThree();
  const handFactory = useMemo(() => new XRHandModelFactory(), []);

  useEffect(() => {
    const xr = gl.xr;
    if (!xr) return;

    const hands = [xr.getHand(0), xr.getHand(1)];
    const cleanups = hands.map((hand) => {
      if (!hand) {
        return () => undefined;
      }

      const profile: "mesh" | "spheres" | "boxes" = "mesh";
      const model = handFactory.createHandModel(hand, profile);
      model.frustumCulled = false;
      hand.add(model);

      if (!hand.parent) {
        scene.add(hand);
      }

      const handleConnected = () => {
        hand.visible = true;
      };

      const handleDisconnected = () => {
        hand.visible = false;
      };

      hand.addEventListener("connected", handleConnected);
      hand.addEventListener("disconnected", handleDisconnected);

      // Default to hidden until WebXR session provides hand data
      hand.visible = false;

      return () => {
        hand.removeEventListener("connected", handleConnected);
        hand.removeEventListener("disconnected", handleDisconnected);
        model.removeFromParent();
        if (hand.parent === scene) {
          scene.remove(hand);
        }
      };
    });

    return () => {
      cleanups.forEach((dispose) => dispose());
    };
  }, [gl, scene, handFactory]);

  return null;
}
