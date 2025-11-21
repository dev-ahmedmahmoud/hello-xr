'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { SceneLighting } from '../components/SceneLighting';
import { Ground } from '../components/Ground';
import { ParticleWord } from '../components/ParticleWord';
import { AvatarHands } from '../components/AvatarHands';
import { ControllerProvider } from '../components/ControllerProvider';
import { VRButtonPortal } from '../components/VRButtonPortal';

export default function Home() {
  return (
    <main className="xr-shell">
      <section className="xr-overlay">
        <div className="xr-overlay__copy">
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
        <div id="vr-button-slot" className="xr-overlay__cta" />
      </section>

      <Canvas
        className="xr-canvas"
        shadows
        camera={{ position: [0, 1.6, 4.2], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{
          alpha: false,
          antialias: true,
        }}
        onCreated={({ gl }) => {
          gl.xr.enabled = true;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.setClearColor('#030014', 1);
        }}
      >
        <color attach="background" args={['#030014']} />
        <fog attach="fog" args={['#030014', 18, 65]} />
        <ControllerProvider>
          <SceneLighting />
          <Suspense fallback={null}>
            <Ground />
            <ParticleWord />
            <AvatarHands />
          </Suspense>
          <VRButtonPortal />
        </ControllerProvider>
      </Canvas>
    </main>
  );
}

