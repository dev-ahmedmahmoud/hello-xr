"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useAnimations, useFBX } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinnedMesh } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useControllerRefs, type Handedness } from "./ControllerProvider";

export function AvatarHands() {
  return (
    <>
      <RiggedHand handedness="left" />
      <RiggedHand handedness="right" />
    </>
  );
}

function RiggedHand({ handedness }: { handedness: Handedness }) {
  const controllers = useControllerRefs();
  const anchor = controllers[handedness];
  const baseModel = useFBX("/models/hands.fbx");
  const hand = useMemo(() => {
    const clone = cloneSkinnedMesh(baseModel);
    clone.name = `${handedness}-avatar-hand`;
    clone.frustumCulled = false;
    clone.scale.setScalar(0.014);
    clone.traverse((child) => {
      if ((child as THREE.SkinnedMesh).isSkinnedMesh) {
        const skinned = child as THREE.SkinnedMesh;
        skinned.castShadow = true;
        skinned.receiveShadow = true;
        const material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color("#f4d8c4"),
          metalness: 0.05,
          roughness: 0.45,
          clearcoat: 0.3,
          clearcoatRoughness: 0.15,
          sheen: 0.3,
          sheenRoughness: 0.6,
          transmission: 0.05,
        }) as THREE.MeshPhysicalMaterial & { skinning: boolean };
        material.skinning = true;
        skinned.material = material;
      }
    });
    return clone;
  }, [baseModel, handedness]);
  const idlePosition = useMemo(
    () =>
      new THREE.Vector3(
        handedness === "left" ? -0.35 : 0.35,
        1.25,
        -0.7,
      ),
    [handedness],
  );
  const idleRotation = useMemo(
    () =>
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          -0.2,
          handedness === "left" ? 0.2 : -0.2,
          handedness === "left" ? 0.35 : -0.35,
        ),
      ),
    [handedness],
  );
  const worldPosition = useMemo(() => new THREE.Vector3(), []);
  const idleTarget = useMemo(() => new THREE.Vector3(), []);
  const tempQuaternion = useMemo(() => new THREE.Quaternion(), []);
  const { actions } = useAnimations(
    (baseModel.animations ?? []) as THREE.AnimationClip[],
    hand,
  );
  const { gl } = useThree();
  const bobPhase = handedness === "left" ? 0 : Math.PI;

  useEffect(() => {
    if (!actions) return;
    const refs = Object.values(actions);
    refs.forEach((action) => action?.reset().fadeIn(0.3).play());
    return () => {
      refs.forEach((action) => action?.fadeOut(0.2));
    };
  }, [actions]);

  useFrame((state, delta) => {
    const lerpFactor = 1 - Math.exp(-delta * 15);
    const slerpFactor = 1 - Math.exp(-delta * 10);
    if (anchor && gl.xr.isPresenting) {
      anchor.getWorldPosition(worldPosition);
      anchor.getWorldQuaternion(tempQuaternion);
      hand.position.lerp(worldPosition, lerpFactor);
      hand.quaternion.slerp(tempQuaternion, slerpFactor);
    } else {
      idleTarget
        .copy(idlePosition)
        .setY(
          idlePosition.y +
            Math.sin(state.clock.elapsedTime * 1.4 + bobPhase) * 0.05,
        );
      hand.position.lerp(idleTarget, 1 - Math.exp(-delta * 3));
      hand.quaternion.slerp(idleRotation, 1 - Math.exp(-delta * 3));
    }
  });

  return <primitive object={hand} />;
}

