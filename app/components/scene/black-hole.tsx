"use client"

import { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { CELESTIAL_BODIES, getBlackHoleScenePosition } from "../../data/celestial-bodies"
import { useSimulationStore } from "../../store/simulation-store"

function RelativisticJet({ direction }: { direction: 1 | -1 }) {
  const particlesRef = useRef<THREE.Points>(null)
  const particleCount = 200

  const { positions, velocities } = useMemo(() => {
    const positions = new Float32Array(particleCount * 3)
    const velocities = new Float32Array(particleCount)

    for (let i = 0; i < particleCount; i++) {
      const spread = Math.random() * 0.5
      const angle = Math.random() * Math.PI * 2
      positions[i * 3] = Math.cos(angle) * spread
      positions[i * 3 + 1] = Math.random() * 30 * direction
      positions[i * 3 + 2] = Math.sin(angle) * spread
      velocities[i] = 0.5 + Math.random() * 1.5
    }

    return { positions, velocities }
  }, [direction])

  useFrame((_, delta) => {
    if (!particlesRef.current) return
    const posArray = particlesRef.current.geometry.attributes.position.array as Float32Array

    for (let i = 0; i < particleCount; i++) {
      posArray[i * 3 + 1] += velocities[i] * delta * 20 * direction

      // Reset particles that go too far
      if (Math.abs(posArray[i * 3 + 1]) > 40) {
        const spread = Math.random() * 0.5
        const angle = Math.random() * Math.PI * 2
        posArray[i * 3] = Math.cos(angle) * spread
        posArray[i * 3 + 1] = direction * 2
        posArray[i * 3 + 2] = Math.sin(angle) * spread
      }
    }

    particlesRef.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={particleCount} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.3} color="#00ffff" transparent opacity={0.8} blending={THREE.AdditiveBlending} />
    </points>
  )
}

function AccretionDisk() {
  const diskRef = useRef<THREE.Group>(null)
  const ringRefs = useRef<THREE.Mesh[]>([])

  const diskTexture = useMemo(() => {
    const size = 768
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")
    if (!ctx) return null

    const cx = size / 2
    const cy = size / 2
    const gradient = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.46)
    gradient.addColorStop(0, "rgba(255,255,255,1)")
    gradient.addColorStop(0.2, "rgba(255, 206, 83, 1)")
    gradient.addColorStop(0.5, "rgba(255, 102, 0, 0.95)")
    gradient.addColorStop(1, "rgba(55, 0, 90, 0)")

    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2)
    ctx.fill()

    for (let i = 0; i < 700; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = size * (0.12 + Math.random() * 0.35)
      const x = cx + Math.cos(angle) * radius
      const y = cy + Math.sin(angle) * radius
      const streakLen = 6 + Math.random() * 20
      ctx.strokeStyle = `rgba(255, ${120 + Math.random() * 120}, ${40 + Math.random() * 60}, ${0.06 + Math.random() * 0.2})`
      ctx.lineWidth = 0.5 + Math.random() * 1.8
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(angle + Math.PI / 2) * streakLen, y + Math.sin(angle + Math.PI / 2) * streakLen)
      ctx.stroke()
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.needsUpdate = true
    return texture
  }, [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    ringRefs.current.forEach((ring, i) => {
      if (ring) {
        ring.rotation.z = t * (1.15 - i * 0.28)
      }
    })

    if (diskRef.current) {
      diskRef.current.rotation.y = t * 0.03
    }
  })

  const ringConfigs = [
    { inner: 2.8, outer: 7.5, emissive: "#ff7a18", opacity: 0.95 },
    { inner: 7.3, outer: 15, emissive: "#892cdc", opacity: 0.5 },
  ]

  return (
    <group ref={diskRef} rotation={[Math.PI / 2.45, 0.28, 0]}>
      {ringConfigs.map((config, i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) ringRefs.current[i] = el
          }}
        >
          <ringGeometry args={[config.inner, config.outer, 192]} />
          <meshStandardMaterial
            map={diskTexture || undefined}
            color="#ffffff"
            emissive={config.emissive}
            emissiveIntensity={i === 0 ? 2.5 : 1.2}
            transparent
            opacity={config.opacity}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            roughness={0.25}
            metalness={0.05}
          />
        </mesh>
      ))}
    </group>
  )
}

function GravitationalLensing() {
  const ringRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = clock.getElapsedTime() * 0.1
    }
  })

  return (
    <group>
      {/* Photon sphere - light orbiting the black hole */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.2, 0.11, 24, 160]} />
        <meshBasicMaterial color="#f8fdff" transparent opacity={0.9} />
      </mesh>

      {/* Einstein ring effect */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.4, 0.08, 24, 160]} />
        <meshBasicMaterial color="#9ecfff" transparent opacity={0.55} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  )
}

function WormholeEffect({ active }: { active: boolean }) {
  const tunnelRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (tunnelRef.current && active) {
      tunnelRef.current.rotation.z = clock.getElapsedTime() * 3
      const scale = 1 + Math.sin(clock.getElapsedTime() * 5) * 0.2
      tunnelRef.current.scale.setScalar(scale)
    }
  })

  if (!active) return null

  return (
    <group>
      {[...Array(5)].map((_, i) => (
        <mesh key={i} ref={i === 0 ? tunnelRef : undefined} position={[0, 0, -i * 2]}>
          <torusGeometry args={[1.5 + i * 0.3, 0.1, 16, 64]} />
          <meshBasicMaterial
            color={i % 2 === 0 ? "#00ffff" : "#ff00ff"}
            transparent
            opacity={0.8 - i * 0.15}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  )
}

export function BlackHole() {
  const meshRef = useRef<THREE.Mesh>(null)
  const glowRef = useRef<THREE.Mesh>(null)
  const groupRef = useRef<THREE.Group>(null)

  const { setSelectedBody, shipPosition, triggerWormhole, isInWormhole, completeWormhole } = useSimulationStore()

  const blackHoleData = CELESTIAL_BODIES.find((b) => b.id === "blackhole")!
  const blackHolePosition = getBlackHoleScenePosition()
  const positionArray: [number, number, number] = [blackHolePosition.x, blackHolePosition.y, blackHolePosition.z]

  const eventHorizonRadius = 3

  useFrame(({ clock }) => {
    if (glowRef.current) {
      const pulse = Math.sin(clock.getElapsedTime() * 2) * 0.15 + 0.85
      glowRef.current.scale.setScalar(pulse)
    }

    if (groupRef.current && !isInWormhole) {
      const bhPos = new THREE.Vector3(...positionArray)
      const shipPos = new THREE.Vector3(shipPosition.x, shipPosition.y, shipPosition.z)
      const distanceToShip = bhPos.distanceTo(shipPos)

      if (distanceToShip < eventHorizonRadius) {
        triggerWormhole()
        // Teleport after a brief delay
        setTimeout(() => {
          completeWormhole()
        }, 1500)
      }
    }
  })

  return (
    <group ref={groupRef} position={positionArray}>
      {/* Event horizon - absolute black sphere */}
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation()
          setSelectedBody(blackHoleData)
        }}
      >
        <sphereGeometry args={[2.15, 96, 96]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Accretion disk */}
      <AccretionDisk />

      {/* Gravitational lensing */}
      <GravitationalLensing />

      {/* Relativistic jets */}
      <RelativisticJet direction={1} />
      <RelativisticJet direction={-1} />

      {/* Inner glow - Hawking radiation visualization */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[2.5, 96, 96]} />
        <meshBasicMaterial color="#ff641f" transparent opacity={0.24} blending={THREE.AdditiveBlending} />
      </mesh>

      {/* Outer dark sphere for depth */}
      <mesh>
        <sphereGeometry args={[32, 40, 40]} />
        <meshBasicMaterial color="#060611" transparent opacity={0.36} side={THREE.BackSide} />
      </mesh>

      {/* Wormhole effect when entering */}
      <WormholeEffect active={isInWormhole} />

      {/* Lighting */}
      <pointLight color="#ff6600" intensity={4} distance={90} decay={2} />
      <pointLight color="#00ffff" intensity={2.5} distance={60} decay={2} position={[0, 12, 0]} />
      <pointLight color="#00ffff" intensity={2.5} distance={60} decay={2} position={[0, -12, 0]} />
    </group>
  )
}
