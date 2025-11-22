"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Float } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  FontLoader,
  MeshSurfaceSampler,
  TextGeometry,
  type TextGeometryParameters,
} from "three-stdlib";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import helvetiker from "three/examples/fonts/helvetiker_regular.typeface.json";
import { useControllerRefs } from "./ControllerProvider";
import { useXRSession } from "./XRSessionContext";

type ParticleData = {
  position: THREE.Vector3;
  target: THREE.Vector3;
  velocity: THREE.Vector3;
  offset: number;
  influence: number;
};

const PARTICLE_COUNT = 10000;
const WORD_SCALE = 0.25;
const LETTER_SPACING = 0.4;
const TEXT_CONTENT = "HELLO WEBXR";
const SPACE_MULTIPLIER = 0.6;
const WELCOME_SCREEN_POSITION: [number, number, number] = [10, 1, 2];
const ACTIVE_EXPERIENCE_POSITION: [number, number, number] = [0.5, 0.5, -1];
const WELCOME_SCREEN_ROTATION: [number, number, number] = [0, Math.PI / 2, 0];
const ACTIVE_EXPERIENCE_ROTATION: [number, number, number] = [0, 0, 0];
const BASE_INFLUENCE_RADIUS = 0.6;
const INFLUENCE_RADIUS = BASE_INFLUENCE_RADIUS / WORD_SCALE;
const PARTICLE_JITTER = 0.15 / WORD_SCALE;
const PARTICLE_RADIUS = 0.04 / WORD_SCALE;
const BASE_PARTICLE_SCALE = 0.09 / WORD_SCALE;
const PULSE_PARTICLE_SCALE = 0.01 / WORD_SCALE;
const INFLUENCE_PARTICLE_SCALE = 0.125 / WORD_SCALE;

export function ParticleWord() {
  const { isPresenting } = useXRSession();
  const { gl } = useThree();
  const [runtimePresenting, setRuntimePresenting] = useState(false);
  const presentingRef = useRef(false);

  useEffect(() => {
    const current = gl.xr.isPresenting;
    presentingRef.current = current;
    const timer = setTimeout(() => setRuntimePresenting(current), 0);
    return () => clearTimeout(timer);
  }, [gl]);

  const sessionActive = isPresenting || runtimePresenting;

  const wordPosition = sessionActive
    ? ACTIVE_EXPERIENCE_POSITION
    : WELCOME_SCREEN_POSITION;
  const wordRotation = sessionActive
    ? ACTIVE_EXPERIENCE_ROTATION
    : WELCOME_SCREEN_ROTATION;
  const word = useMemo(() => createHelloWordSamples(PARTICLE_COUNT), []);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useMemo<ParticleData[]>(() => {
    const result: ParticleData[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const index = i * 3;
      const target = new THREE.Vector3(
        word.positions[index],
        word.positions[index + 1],
        word.positions[index + 2]
      );
      result.push({
        target,
        position: target
          .clone()
          .add(
            new THREE.Vector3(
              (pseudoRandom(i, 0) - 0.5) * PARTICLE_JITTER,
              (pseudoRandom(i, 1) - 0.5) * PARTICLE_JITTER,
              (pseudoRandom(i, 2) - 0.5) * PARTICLE_JITTER
            )
          ),
        velocity: new THREE.Vector3(),
        offset: pseudoRandom(i, 3) * Math.PI * 2,
        influence: 0,
      });
    }
    return result;
  }, [word.positions]);
  const particlesRef = useRef<ParticleData[]>(particles);

  useEffect(() => {
    particlesRef.current = particles;
  }, [particles]);

  const geometry = useMemo(
    () => new THREE.IcosahedronGeometry(PARTICLE_RADIUS, 1),
    []
  );
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        metalness: 0.2,
        roughness: 0.35,
        emissive: new THREE.Color("#4011a7"),
        emissiveIntensity: 0.8,
        vertexColors: true,
      }),
    []
  );
  const controllerRefs = useControllerRefs();
  const tempObject = useMemo(() => new THREE.Object3D(), []);
  const tempVector = useMemo(() => new THREE.Vector3(), []);
  const wordOffset = useMemo(
    () => new THREE.Vector3(...WELCOME_SCREEN_POSITION),
    []
  );
  const tempHandLocal = useMemo(() => new THREE.Vector3(), []);
  const leftPos = useMemo(() => new THREE.Vector3(), []);
  const rightPos = useMemo(() => new THREE.Vector3(), []);
  const leftTip = useMemo(() => new THREE.Vector3(), []);
  const rightTip = useMemo(() => new THREE.Vector3(), []);
  const colorHelper = useMemo(() => new THREE.Color(), []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    if (sessionActive) {
      wordOffset.set(...ACTIVE_EXPERIENCE_POSITION);
    } else {
      wordOffset.set(...WELCOME_SCREEN_POSITION);
    }
  }, [sessionActive, wordOffset]);

  useEffect(() => {
    if (!meshRef.current) return;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const index = i * 3;
      colorHelper.setRGB(
        word.colors[index],
        word.colors[index + 1],
        word.colors[index + 2]
      );
      meshRef.current.setColorAt(i, colorHelper);
    }
    meshRef.current.instanceColor!.needsUpdate = true;
  }, [colorHelper, word.colors]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const presenting = state.gl.xr.isPresenting;
    if (presenting !== presentingRef.current) {
      presentingRef.current = presenting;
      setRuntimePresenting(presenting);
    }
    const dt = Math.min(delta, 1 / 60);
    const hands: THREE.Vector3[] = [];
    collectHandSamples(controllerRefs.left, leftPos, leftTip, hands);
    collectHandSamples(controllerRefs.right, rightPos, rightTip, hands);

    const time = state.clock.elapsedTime;
    particlesRef.current.forEach((particle, index) => {
      let maxInfluence = particle.influence;
      hands.forEach((handPosition) => {
        tempHandLocal
          .copy(handPosition)
          .sub(wordOffset)
          .divideScalar(WORD_SCALE);
        const distance = tempHandLocal.distanceTo(particle.position);
        const influenceRadius = INFLUENCE_RADIUS;
        if (distance < influenceRadius) {
          const direction = tempVector
            .copy(particle.position)
            .sub(tempHandLocal)
            .normalize();
          const strength = (influenceRadius - distance) / influenceRadius;
          particle.velocity.addScaledVector(direction, strength * 6 * dt);
          maxInfluence = Math.max(maxInfluence, strength);
        }
      });
      particle.influence = THREE.MathUtils.damp(
        particle.influence,
        maxInfluence,
        8,
        dt
      );
      tempVector.subVectors(particle.target, particle.position);
      particle.velocity.addScaledVector(tempVector, 3 * dt);
      tempVector.set(
        Math.sin(time * 1.2 + particle.offset),
        Math.cos(time * 1.4 + particle.offset),
        Math.sin(time * 0.8 + particle.offset)
      );
      particle.velocity.addScaledVector(tempVector, 0.05 * dt);
      particle.velocity.multiplyScalar(0.9);
      particle.position.addScaledVector(particle.velocity, dt * 60);

      tempObject.position.copy(particle.position);
      const scale =
        BASE_PARTICLE_SCALE +
        Math.sin(time * 2 + particle.offset) * PULSE_PARTICLE_SCALE +
        particle.influence * INFLUENCE_PARTICLE_SCALE;
      tempObject.scale.setScalar(scale);
      tempObject.lookAt(0, particle.position.y, -10);
      tempObject.updateMatrix();
      mesh.setMatrixAt(index, tempObject.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group rotation={wordRotation} position={wordPosition} scale={WORD_SCALE}>
      <Float floatIntensity={0.4} rotationIntensity={0.1} speed={0.6}>
        <instancedMesh
          ref={meshRef}
          args={[geometry, material, PARTICLE_COUNT]}
          frustumCulled={false}
        />
      </Float>
    </group>
  );
}

function collectHandSamples(
  anchor: THREE.Object3D | null,
  wristTarget: THREE.Vector3,
  tipTarget: THREE.Vector3,
  out: THREE.Vector3[]
) {
  if (!anchor) return;
  const indexTip = anchor.getObjectByName("index-finger-tip");
  if (indexTip) {
    indexTip.getWorldPosition(tipTarget);
    out.push(tipTarget);
    return;
  }
  const thumbTip = anchor.getObjectByName("thumb-tip");
  if (thumbTip) {
    thumbTip.getWorldPosition(tipTarget);
    out.push(tipTarget);
    return;
  }
  anchor.getWorldPosition(wristTarget);
  out.push(wristTarget);
}

type FontJson = Parameters<FontLoader["parse"]>[0];
type ParsedFont = ReturnType<FontLoader["parse"]>;

function createHelloWordSamples(count: number) {
  const loader = new FontLoader();
  const font = loader.parse(helvetiker as unknown as FontJson);
  const textParams = {
    font,
    size: 2.2,
    height: 0.4,
    curveSegments: 12,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.05,
    bevelSegments: 5,
  } as TextGeometryParameters & { bevelSegments: number };
  const geometry = buildSpacedTextGeometry(TEXT_CONTENT, textParams);
  const mesh = new THREE.Mesh(geometry);
  const sampler = new MeshSurfaceSampler(mesh).setWeightAttribute(null).build();
  const point = new THREE.Vector3();
  const color = new THREE.Color();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    sampler.sample(point);
    point.multiplyScalar(0.7);
    point.y += 1.4;
    const index = i * 3;
    positions[index] = point.x;
    positions[index + 1] = point.y;
    positions[index + 2] = point.z;
    color.setHSL(
      0.58 + 0.2 * Math.sin(point.x * 0.5 + pseudoRandom(i, 4) * 0.5),
      0.7,
      0.58 + pseudoRandom(i, 5) * 0.1
    );
    colors[index] = color.r;
    colors[index + 1] = color.g;
    colors[index + 2] = color.b;
  }
  geometry.dispose();
  return { positions, colors };
}

function buildSpacedTextGeometry(
  text: string,
  params: TextGeometryParameters & { font: ParsedFont }
) {
  const letters = text.split("");
  const letterGeometries: THREE.BufferGeometry[] = [];
  let cursor = 0;
  const baseSize = params.size ?? 1;
  letters.forEach((letter) => {
    if (letter === " ") {
      cursor += baseSize * SPACE_MULTIPLIER + LETTER_SPACING;
      return;
    }
    const letterGeometry = new TextGeometry(letter, params);
    letterGeometry.computeBoundingBox();
    letterGeometry.translate(cursor, 0, 0);
    const letterWidth =
      (letterGeometry.boundingBox?.max.x ?? 0) -
      (letterGeometry.boundingBox?.min.x ?? 0);
    cursor += letterWidth + LETTER_SPACING;
    letterGeometries.push(letterGeometry);
  });
  const merged = mergeGeometries(letterGeometries, true);
  merged.center();
  return merged;
}

function pseudoRandom(index: number, offset = 0) {
  const x = Math.sin(index * 12.9898 + offset * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
