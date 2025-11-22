"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { WebGLRenderer } from "three";

type XRButtonsProps = {
  renderer: WebGLRenderer | null;
};

type SupportState = "unknown" | "supported" | "unsupported";

export function XRButtons({ renderer }: XRButtonsProps) {
  const [vrSupport, setVrSupport] = useState<SupportState>("unknown");
  const [arSupport, setArSupport] = useState<SupportState>("unknown");

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.xr) {
      const timer = setTimeout(() => {
        setVrSupport("unsupported");
        setArSupport("unsupported");
      }, 0);
      return () => clearTimeout(timer);
    }
    let mounted = true;
    navigator.xr
      .isSessionSupported("immersive-vr")
      .then((supported) => {
        if (!mounted) return;
        setVrSupport(supported ? "supported" : "unsupported");
      })
      .catch(() => {
        if (!mounted) return;
        setVrSupport("unsupported");
      });
    navigator.xr
      .isSessionSupported("immersive-ar")
      .then((supported) => {
        if (!mounted) return;
        setArSupport(supported ? "supported" : "unsupported");
      })
      .catch(() => {
        if (!mounted) return;
        setArSupport("unsupported");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isRendererReady = !!renderer;

  const handleRequestSession = useCallback(
    async (mode: XRSessionMode) => {
      if (!renderer || typeof navigator === "undefined" || !navigator.xr) {
        console.warn("XR renderer not ready or WebXR unavailable.");
        return;
      }
      const init: XRSessionInit =
        mode === "immersive-ar"
          ? {
              requiredFeatures: ["local-floor"],
              optionalFeatures: ["dom-overlay", "hand-tracking"],
              domOverlay: { root: document.body },
            }
          : {
              requiredFeatures: ["local-floor"],
              optionalFeatures: ["hand-tracking", "layers"],
            };
      try {
        const session = await navigator.xr.requestSession(mode, init);
        await renderer.xr.setSession(session);
      } catch (error) {
        console.error(`Failed to start ${mode} session`, error);
      }
    },
    [renderer]
  );

  const vrLabel = useMemo(() => {
    if (vrSupport === "unsupported") return "VR Unsupported";
    if (!isRendererReady) return "Renderer starting…";
    return "Enter VR";
  }, [vrSupport, isRendererReady]);

  const arLabel = useMemo(() => {
    if (arSupport === "unsupported") return "AR Unsupported";
    if (!isRendererReady) return "Renderer starting…";
    return "Enter AR";
  }, [arSupport, isRendererReady]);

  return (
    <div className="xr-button-stack">
      <button
        id="webxr-enter-button"
        type="button"
        disabled={!isRendererReady || vrSupport !== "supported"}
        onClick={() => handleRequestSession("immersive-vr")}
      >
        {vrLabel}
      </button>
      <button
        id="webxr-ar-button"
        type="button"
        disabled={!isRendererReady || arSupport !== "supported"}
        onClick={() => handleRequestSession("immersive-ar")}
      >
        {arLabel}
      </button>
    </div>
  );
}
