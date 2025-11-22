"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import * as THREE from "three";
import { SceneLighting } from "../components/SceneLighting";
import { Ground } from "../components/Ground";
import { ParticleWord } from "../components/ParticleWord";
import { AvatarHands } from "../components/AvatarHands";
import { ControllerProvider } from "../components/ControllerProvider";
import { XRSessionProvider } from "../components/XRSessionContext";
import { XRSceneEnvironment } from "../components/XRSceneEnvironment";
import { XRButtons } from "../components/XRButtons";

export default function Home() {
  const [renderer, setRenderer] = useState<THREE.WebGLRenderer | null>(null);
  return (
    <main className="xr-shell">
      <section className="xr-overlay">
        <div className="xr-overlay__content">
          <div className="xr-overlay__text">
            <p className="xr-overlay__eyebrow">Meta Quest ready</p>
            <h1>Hello WebXR</h1>
            <p>
              Strap on your Quest browser, tap enter VR, and reach out for the
              floating letters. The particles ripple, wrap, and settle back into
              position as your avatar&apos;s arms sweep through them.
            </p>
            <ul>
              <li>Enter immersive mode with the button below</li>
              <li>Look at your tracked forearms only—no floating heads</li>
              <li>Brush through the letters to scatter the particles</li>
            </ul>
          </div>
          <XRButtons renderer={renderer} />
        </div>
      </section>

      <Canvas
        className="xr-canvas"
        shadows
        camera={{ position: [20, 1.6, 4.2], fov: 25 }}
        dpr={[1, 1.5]}
        gl={{
          alpha: true,
          antialias: true,
        }}
        onCreated={({ gl }) => {
          setRenderer(gl);
          gl.xr.enabled = true;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.setClearColor("#030014", 1);
        }}
      >
        <ControllerProvider>
          <XRSessionProvider>
            <XRSceneEnvironment />
            <SceneLighting />
            <Suspense fallback={null}>
              <Ground />
              <ParticleWord />
              <AvatarHands />
            </Suspense>
          </XRSessionProvider>
        </ControllerProvider>
      </Canvas>
    </main>
  );
}
