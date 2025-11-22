"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";

type XRSessionModeState = {
  mode: XRSessionMode | "none";
  isPresenting: boolean;
  isAR: boolean;
  isVR: boolean;
};

const XRSessionContext = createContext<XRSessionModeState>({
  mode: "none",
  isPresenting: false,
  isAR: false,
  isVR: false,
});

export function XRSessionProvider({ children }: PropsWithChildren) {
  const { gl } = useThree();
  const [mode, setMode] = useState<XRSessionMode | "none">("none");
  const lastPresenting = useRef<boolean>(false);

  const XR_MODE_FALLBACK: XRSessionMode | "none" = "none";

  const extractSessionMode = (
    session: XRSession | null
  ): XRSessionMode | "none" => {
    if (!session) return XR_MODE_FALLBACK;
    const withMode = session as XRSession & { mode?: XRSessionMode };
    return withMode.mode ?? XR_MODE_FALLBACK;
  };

  useEffect(() => {
    const xr = gl.xr;
    if (!xr) return;

    const updateMode = () => {
      const session = xr.getSession();
      setMode(extractSessionMode(session));
      lastPresenting.current = xr.isPresenting;
    };

    xr.addEventListener("sessionstart", updateMode);
    xr.addEventListener("sessionend", updateMode);
    updateMode();

    return () => {
      xr.removeEventListener("sessionstart", updateMode);
      xr.removeEventListener("sessionend", updateMode);
    };
  }, [gl]);

  useFrame(() => {
    const presenting = gl.xr.isPresenting;
    if (presenting !== lastPresenting.current) {
      lastPresenting.current = presenting;
      const session = gl.xr.getSession();
      setMode(extractSessionMode(session));
    }
  });

  useEffect(() => {
    if (mode === "immersive-ar") {
      gl.setClearColor(0x000000, 0);
    } else {
      gl.setClearColor("#030014", 1);
    }
  }, [gl, mode]);

  const value = useMemo<XRSessionModeState>(
    () => ({
      mode,
      isPresenting: mode !== "none",
      isAR: mode === "immersive-ar",
      isVR: mode === "immersive-vr",
    }),
    [mode]
  );

  return (
    <XRSessionContext.Provider value={value}>
      {children}
    </XRSessionContext.Provider>
  );
}

export function useXRSession() {
  return useContext(XRSessionContext);
}
