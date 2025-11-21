"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export type Handedness = "left" | "right";

type XRControllerEvent = THREE.Event & { data?: XRInputSource };
type ControllerRefs = Record<Handedness, THREE.Object3D | null>;

const ControllerContext = createContext<ControllerRefs>({
  left: null,
  right: null,
});

export function ControllerProvider({ children }: PropsWithChildren) {
  const { gl, scene } = useThree();
  const [controllers, setControllers] = useState<ControllerRefs>({
    left: null,
    right: null,
  });

  const setAnchor = useCallback(
    (handedness: Handedness, anchor: THREE.Object3D | null) => {
      setControllers((prev) => {
        if (prev[handedness] === anchor) {
          return prev;
        }
        return { ...prev, [handedness]: anchor };
      });
    },
    [],
  );

  const clearAnchor = useCallback(
    (handedness: Handedness, anchor: THREE.Object3D) => {
      setControllers((prev) => {
        if (prev[handedness] !== anchor) {
          return prev;
        }
        return { ...prev, [handedness]: null };
      });
    },
    [],
  );

  useEffect(() => {
    const attachments = [
      gl.xr.getControllerGrip(0),
      gl.xr.getControllerGrip(1),
      gl.xr.getHand(0),
      gl.xr.getHand(1),
    ];
    attachments.forEach((object) => {
      if (!scene.children.includes(object)) {
        scene.add(object);
      }
    });
    return () => {
      attachments.forEach((object) => {
        if (scene.children.includes(object)) {
          scene.remove(object);
        }
      });
    };
  }, [gl, scene]);

  useEffect(() => {
    const cleanups = [0, 1].map((index) => {
      const controller = gl.xr.getController(index);
      const grip = gl.xr.getControllerGrip(index);
      const hand = gl.xr.getHand(index);
      const fallback: Handedness = index === 0 ? "left" : "right";

      const resolveHandedness = (
        event: XRControllerEvent,
      ): Handedness | null => {
        const handedness = (event.data?.handedness ?? fallback) as XRHandedness;
        if (handedness === "none") {
          return null;
        }
        return handedness as Handedness;
      };

      const handleControllerConnected = (event: XRControllerEvent) => {
        const handedness = resolveHandedness(event);
        if (!handedness) return;
        setAnchor(handedness, grip);
      };

      const handleControllerDisconnected = (event: XRControllerEvent) => {
        const handedness = resolveHandedness(event);
        if (!handedness) return;
        clearAnchor(handedness, grip);
      };

      const handleHandConnected = (event: XRControllerEvent) => {
        const handedness = resolveHandedness(event);
        if (!handedness) return;
        setAnchor(handedness, hand);
      };

      const handleHandDisconnected = (event: XRControllerEvent) => {
        const handedness = resolveHandedness(event);
        if (!handedness) return;
        clearAnchor(handedness, hand);
      };

      controller.addEventListener("connected", handleControllerConnected);
      controller.addEventListener("disconnected", handleControllerDisconnected);
      hand.addEventListener("connected", handleHandConnected);
      hand.addEventListener("disconnected", handleHandDisconnected);

      return () => {
        controller.removeEventListener("connected", handleControllerConnected);
        controller.removeEventListener(
          "disconnected",
          handleControllerDisconnected,
        );
        hand.removeEventListener("connected", handleHandConnected);
        hand.removeEventListener("disconnected", handleHandDisconnected);
      };
    });

    return () => {
      cleanups.forEach((dispose) => dispose());
      setControllers({ left: null, right: null });
    };
  }, [clearAnchor, gl, setAnchor]);

  return (
    <ControllerContext.Provider value={controllers}>
      {children}
    </ControllerContext.Provider>
  );
}

export function useControllerRefs() {
  return useContext(ControllerContext);
}

