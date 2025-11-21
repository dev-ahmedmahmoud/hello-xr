"use client";

import { useEffect, useMemo, useRef } from "react";
import { Float } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  FontLoader,
  MeshSurfaceSampler,
  TextGeometry,
  type TextGeometryParameters,
} from "three-stdlib";
import helvetiker from "three/examples/fonts/helvetiker_regular.typeface.json";
import { useControllerRefs } from "./ControllerProvider";

type ParticleData = {
  position: THREE.Vector3;
  target: THREE.Vector3;
  velocity: THREE.Vector3;
  offset: number;
  influence: number;
};

const PARTICLE_COUNT = 2400;

export function ParticleWord() {
  const word = useMemo(() => createHelloWordSamples(PARTICLE_COUNT), []);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useMemo<ParticleData[]>(() => {
    const result: ParticleData[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const index = i * 3;
      const target = new THREE.Vector3(
        word.positions[index],
        word.positions[index + 1],
        word.positions[index + 2],
      );
      result.push({
        target,
        position: target
          .clone()
          .add(
            new THREE.Vector3(
              (pseudoRandom(i, 0) - 0.5) * 0.15,
              (pseudoRandom(i, 1) - 0.5) * 0.15,
              (pseudoRandom(i, 2) - 0.5) * 0.15,
            ),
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

  const geometry = useMemo(() => new THREE.IcosahedronGeometry(0.08, 1), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        metalness: 0.2,
        roughness: 0.35,
        emissive: new THREE.Color("#4011a7"),
        emissiveIntensity: 0.8,
        vertexColors: true,
      }),
    [],
  );
  const controllerRefs = useControllerRefs();
  const tempObject = useMemo(() => new THREE.Object3D(), []);
  const tempVector = useMemo(() => new THREE.Vector3(), []);
  const leftPos = useMemo(() => new THREE.Vector3(), []);
  const rightPos = useMemo(() => new THREE.Vector3(), []);
  const colorHelper = useMemo(() => new THREE.Color(), []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    if (!meshRef.current) return;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const index = i * 3;
      colorHelper.setRGB(
        word.colors[index],
        word.colors[index + 1],
        word.colors[index + 2],
      );
      meshRef.current.setColorAt(i, colorHelper);
    }
    meshRef.current.instanceColor!.needsUpdate = true;
  }, [colorHelper, word.colors]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 1 / 60);
    const hands: THREE.Vector3[] = [];
    if (controllerRefs.left) {
      controllerRefs.left.getWorldPosition(leftPos);
      hands.push(leftPos);
    }
    if (controllerRefs.right) {
      controllerRefs.right.getWorldPosition(rightPos);
      hands.push(rightPos);
    }

    const time = state.clock.elapsedTime;
    particlesRef.current.forEach((particle, index) => {
      let maxInfluence = particle.influence;
      hands.forEach((handPosition) => {
        const distance = handPosition.distanceTo(particle.position);
        const influenceRadius = 0.6;
        if (distance < influenceRadius) {
          const direction = tempVector
            .copy(particle.position)
            .sub(handPosition)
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
        dt,
      );
      tempVector.subVectors(particle.target, particle.position);
      particle.velocity.addScaledVector(tempVector, 3 * dt);
      tempVector.set(
        Math.sin(time * 1.2 + particle.offset),
        Math.cos(time * 1.4 + particle.offset),
        Math.sin(time * 0.8 + particle.offset),
      );
      particle.velocity.addScaledVector(tempVector, 0.05 * dt);
      particle.velocity.multiplyScalar(0.9);
      particle.position.addScaledVector(particle.velocity, dt * 60);

      tempObject.position.copy(particle.position);
      const scale =
        0.18 +
        Math.sin(time * 2 + particle.offset) * 0.02 +
        particle.influence * 0.25;
      tempObject.scale.setScalar(scale);
      tempObject.lookAt(0, particle.position.y, -10);
      tempObject.updateMatrix();
      mesh.setMatrixAt(index, tempObject.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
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

type FontJson = Parameters<FontLoader["parse"]>[0];

function createHelloWordSamples(count: number) {
  const loader = new FontLoader();
  const font = loader.parse(helvetiker as unknown as FontJson);
  const geometry = new TextGeometry(
    "HELLO WEBXR",
    {
      font,
      size: 2.2,
      height: 0.4,
      curveSegments: 12,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.05,
      bevelSegments: 5,
    } as TextGeometryParameters & { bevelSegments: number },
  );
  geometry.center();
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
      0.58 + pseudoRandom(i, 5) * 0.1,
    );
    colors[index] = color.r;
    colors[index + 1] = color.g;
    colors[index + 2] = color.b;
  }
  geometry.dispose();
  return { positions, colors };
}

function pseudoRandom(index: number, offset = 0) {
  const x = Math.sin(index * 12.9898 + offset * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

