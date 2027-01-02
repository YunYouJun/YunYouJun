import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import {
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  TorusGeometry,
} from 'three'
import { ground, landmarks, smooth } from '../game/level'
import { mergeStaticMeshesByMaterial } from './batch'
import { group, randomSource } from './models'
import { roundedArrow } from './parts'
import { desktopQuality } from './quality'
import { bakeBeamFade, featherLightShell } from './softLight'
import { makeFoliage } from './stylizedFoliage'
import { buildWatermelonSlice } from './watermelon'

export const meadowDecorSpots = [
  { id: 'camp', x: 60.6, z: 15.2, radius: 3.4 },
  { id: 'lighthouse', x: 76.2, z: -9.8, radius: 3.2 },
  { id: 'cloudSwing', x: 81.8, z: -14.2, radius: 3.0 },
  { id: 'signpost', x: 57.8, z: 2.2, radius: 1.6 },
  { id: 'cloudBench', x: 61.4, z: -4.4, radius: 2.1 },
] as const

interface SwayNode {
  node: Group
  phase: number
  amp: number
  speed: number
}

interface GlowEntry {
  mat: MeshBasicMaterial
  dayOpacity: number
  nightOpacity: number
  phase: number
}

interface TreePlacement {
  x: number
  z: number
  scale: number
  kind: 'oak' | 'cypress' | 'peach'
  yaw: number
  mobileKeep: boolean
}

const TREE_PLACEMENTS: readonly TreePlacement[] = [
  // Hero landmarks replacing close 2D billboard trees.
  { x: landmarks[2].x, z: landmarks[2].z, scale: 1.12, kind: 'peach', yaw: 0.4, mobileKeep: true },
  { x: 55.5, z: -14.35, scale: 1.22, kind: 'oak', yaw: 0.8, mobileKeep: true },
  { x: 73.8, z: 9.2, scale: 0.96, kind: 'oak', yaw: -0.6, mobileKeep: true },
  { x: 94.1, z: -33.4, scale: 0.95, kind: 'oak', yaw: 1.2, mobileKeep: true },
  // Rolling-hill handcrafted 3D grove framing the cozy meadow.
  { x: 59.2, z: -22.5, scale: 1.05, kind: 'cypress', yaw: 0.2, mobileKeep: true },
  { x: 65.8, z: -20.2, scale: 0.92, kind: 'oak', yaw: 1.7, mobileKeep: true },
  { x: 72.5, z: -28.0, scale: 1.18, kind: 'cypress', yaw: 2.4, mobileKeep: false },
  { x: 84.5, z: -31.2, scale: 1.06, kind: 'oak', yaw: -1.1, mobileKeep: false },
  { x: 96.5, z: -18.5, scale: 1.12, kind: 'cypress', yaw: 0.6, mobileKeep: true },
  { x: 93.2, z: -6.2, scale: 1.02, kind: 'oak', yaw: -0.3, mobileKeep: true },
  { x: 88.4, z: 7.4, scale: 1.15, kind: 'oak', yaw: 1.5, mobileKeep: true },
  { x: 82.6, z: 16.4, scale: 0.94, kind: 'cypress', yaw: 0.9, mobileKeep: false },
  { x: 78.2, z: 24.8, scale: 1.2, kind: 'oak', yaw: -1.9, mobileKeep: false },
  { x: 66.8, z: 26.5, scale: 1.04, kind: 'cypress', yaw: 2.1, mobileKeep: true },
  { x: 57.6, z: 22.8, scale: 0.96, kind: 'oak', yaw: -0.8, mobileKeep: false },
  { x: 99.5, z: 12.8, scale: 1.24, kind: 'cypress', yaw: 1.1, mobileKeep: false },
  { x: 102.0, z: -11.5, scale: 1.18, kind: 'oak', yaw: 0.4, mobileKeep: false },
  { x: 84.0, z: 30.2, scale: 1.08, kind: 'oak', yaw: 2.7, mobileKeep: false },
]

function addOwnedCylinder(
  m: Models,
  parent: Group,
  rTop: number,
  rBot: number,
  height: number,
  segs: number,
  color: string,
  pos: [number, number, number],
) {
  const mesh = m.mesh(parent, new CylinderGeometry(rTop, rBot, height, segs), color, pos)
  mesh.userData.ownedGeo = true
  return mesh
}

function addOwnedCone(
  m: Models,
  parent: Group,
  radius: number,
  height: number,
  segs: number,
  color: string,
  pos: [number, number, number],
) {
  const mesh = m.mesh(parent, new ConeGeometry(radius, height, segs), color, pos)
  mesh.userData.ownedGeo = true
  return mesh
}

function addOwnedTorus(
  m: Models,
  parent: Group,
  radius: number,
  tube: number,
  radialSegs: number,
  tubularSegs: number,
  color: string,
  pos: [number, number, number],
) {
  const mesh = m.mesh(parent, new TorusGeometry(radius, tube, radialSegs, tubularSegs), color, pos)
  mesh.userData.ownedGeo = true
  return mesh
}

function disableShadowOnMobile(parent: Group, mobile: boolean) {
  if (!mobile)
    return
  parent.traverse((child) => {
    if (child instanceof Mesh)
      child.castShadow = false
  })
}

function buildCampVignette(
  m: Models,
  parent: Group,
  glows: GlowEntry[],
  mobile: boolean,
) {
  const spot = meadowDecorSpots[0]
  const root = group(parent, spot.x, ground(spot.x, spot.z) - 0.04, spot.z)
  root.name = 'MeadowCamp'
  root.rotation.y = 0.48

  const staticPart = group(root)
  // Cozy A-frame canvas tent (cream roof + terracotta ridge & trim).
  const tent = group(staticPart, -0.65, 0, -0.45)
  tent.rotation.y = 0.35
  const slopeL = group(tent, -0.58, 0.78, 0)
  slopeL.rotation.z = -0.56
  m.box(slopeL, '#fff4dc', [0, 0, 0], [0.11, 1.88, 2.1], 0.03)
  m.batch(slopeL)
  const slopeR = group(tent, 0.58, 0.78, 0)
  slopeR.rotation.z = 0.56
  m.box(slopeR, '#fff4dc', [0, 0, 0], [0.11, 1.88, 2.1], 0.03)
  m.batch(slopeR)
  m.box(tent, '#d96b43', [0, 1.54, 0], [0.22, 0.14, 2.22], 0.05)
  m.box(tent, '#e7c6a2', [0, 0.06, 0], [2.04, 0.12, 2.16], 0.03)
  m.box(tent, '#d96b43', [0, 0.74, -0.96], [1.15, 1.38, 0.12], 0.04)
  for (const side of [-1, 1]) {
    const pole = m.beam(tent, '#8c5d3b', [side * 0.92, 0, 1.06], [0, 1.58, 1.06], 0.045)
    pole.castShadow = !mobile
  }

  // Warm interior tent glow cube.
  const tentGlowMat = new MeshBasicMaterial({ color: '#ffcf76', transparent: true, opacity: 0.42 })
  const tentGlow = m.box(root, tentGlowMat, [-0.65, 0.52, -0.45], [0.95, 0.85, 1.35], 0.04)
  tentGlow.rotation.y = 0.35
  tentGlow.castShadow = false
  tentGlow.userData.keepColor = true
  glows.push({ mat: tentGlowMat, dayOpacity: 0.16, nightOpacity: 0.86, phase: 0.4 })

  // Mini stump table + two ceramic mugs + watermelon wedge.
  addOwnedCylinder(m, staticPart, 0.58, 0.64, 0.44, 12, '#8b5e3c', [1.12, 0.22, 0.55])
  addOwnedCylinder(m, staticPart, 0.56, 0.56, 0.05, 12, '#e2be8d', [1.12, 0.46, 0.55])
  addOwnedCylinder(m, staticPart, 0.09, 0.08, 0.16, 10, '#fffdf6', [0.88, 0.56, 0.42])
  addOwnedCylinder(m, staticPart, 0.09, 0.08, 0.16, 10, '#89c7f2', [1.34, 0.56, 0.64])
  // Sliced watermelon wedge reused from shared watermelon module.
  buildWatermelonSlice(m, staticPart, { detail: 'mini', platter: false, position: [1.12, 0.485, 0.52], scale: 0.42 })
  // Cute wooden stools.
  for (const [sx, sz] of [[1.82, 0.25], [0.65, 1.24]] as const) {
    addOwnedCylinder(m, staticPart, 0.24, 0.22, 0.07, 10, '#c78c57', [sx, 0.28, sz])
    addOwnedCylinder(m, staticPart, 0.05, 0.06, 0.26, 7, '#7c5238', [sx, 0.13, sz])
  }

  // Mini charcoal BBQ grill (2026 Christmas roommate BBQ nod).
  const grillX = 1.48
  const grillZ = -0.82
  addOwnedCylinder(m, staticPart, 0.34, 0.28, 0.24, 12, '#343b45', [grillX, 0.68, grillZ])
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3
    m.beam(staticPart, '#495260', [grillX + Math.cos(a) * 0.24, 0.6, grillZ + Math.sin(a) * 0.24], [grillX + Math.cos(a) * 0.34, 0.0, grillZ + Math.sin(a) * 0.34], 0.035)
  }
  const emberMat = new MeshBasicMaterial({ color: '#ff7a24', transparent: true, opacity: 0.72 })
  const ember = m.mesh(root, new CylinderGeometry(0.28, 0.24, 0.06, 12), emberMat, [grillX, 0.81, grillZ])
  ember.castShadow = false
  ember.userData.keepColor = true
  glows.push({ mat: emberMat, dayOpacity: 0.62, nightOpacity: 0.96, phase: 1.7 })
  // Tiny skewers across the grill.
  for (const offset of [-0.1, 0.02, 0.14]) {
    m.beam(staticPart, '#e2be8d', [grillX - 0.32, 0.86, grillZ + offset], [grillX + 0.34, 0.86, grillZ + offset], 0.014)
    m.ball(staticPart, '#c4643a', [grillX - 0.08, 0.86, grillZ + offset], [0.045, 0.038, 0.038])
    m.ball(staticPart, '#e0894a', [grillX + 0.08, 0.86, grillZ + offset], [0.045, 0.038, 0.038])
  }

  // Fairy-light string between two wooden posts.
  const postL: [number, number] = [-1.85, 0.95]
  const postR: [number, number] = [2.15, 0.95]
  addOwnedCylinder(m, staticPart, 0.055, 0.07, 1.9, 8, '#7c5238', [postL[0], 0.95, postL[1]])
  addOwnedCylinder(m, staticPart, 0.055, 0.07, 1.9, 8, '#7c5238', [postR[0], 0.95, postR[1]])
  const bulbCount = 7
  const bulbMat = new MeshBasicMaterial({ color: '#ffe388', transparent: true, opacity: 0.65 })
  const bulbsGroup = group(root)
  for (let i = 0; i < bulbCount; i++) {
    const u = (i + 0.5) / bulbCount
    const bx = postL[0] + (postR[0] - postL[0]) * u
    const sag = Math.sin(u * Math.PI) * 0.38
    const by = 1.8 - sag
    const bulb = m.ball(bulbsGroup, bulbMat, [bx, by, postL[1]], [0.068, 0.075, 0.068])
    bulb.castShadow = false
    bulb.userData.keepColor = true
    if (i < bulbCount - 1) {
      const nextU = (i + 1.5) / bulbCount
      const nx = postL[0] + (postR[0] - postL[0]) * nextU
      const ny = 1.8 - Math.sin(nextU * Math.PI) * 0.38
      m.beam(staticPart, '#3d332c', [bx, by + 0.05, postL[1]], [nx, ny + 0.05, postL[1]], 0.012)
    }
  }
  mergeStaticMeshesByMaterial(bulbsGroup)
  glows.push({ mat: bulbMat, dayOpacity: 0.45, nightOpacity: 0.98, phase: 2.3 })

  m.batch(staticPart)
  disableShadowOnMobile(root, mobile)
}

function buildLighthouseVignette(
  m: Models,
  parent: Group,
  glows: GlowEntry[],
  mobile: boolean,
) {
  const spot = meadowDecorSpots[1]
  const root = group(parent, spot.x, ground(spot.x, spot.z) - 0.08, spot.z)
  root.name = 'MeadowLighthouse'
  root.rotation.y = -0.55

  const staticPart = group(root)
  // Candy-striped mini coastal lighthouse (nod to seaside hometown).
  addOwnedCylinder(m, staticPart, 0.88, 1.04, 0.45, 14, '#8d96a0', [0, 0.22, 0])
  addOwnedCylinder(m, staticPart, 0.72, 0.82, 0.95, 14, '#fff5e4', [0, 0.9, 0])
  addOwnedCylinder(m, staticPart, 0.64, 0.72, 0.65, 14, '#e05846', [0, 1.7, 0])
  addOwnedCylinder(m, staticPart, 0.56, 0.64, 0.75, 14, '#fff5e4', [0, 2.4, 0])
  addOwnedCylinder(m, staticPart, 0.5, 0.56, 0.5, 14, '#e05846', [0, 3.02, 0])
  // Brass gallery ring.
  addOwnedCylinder(m, staticPart, 0.68, 0.64, 0.12, 16, '#c69a4b', [0, 3.3, 0])
  addOwnedTorus(m, staticPart, 0.62, 0.032, 6, 20, '#c69a4b', [0, 3.55, 0]).rotation.x = Math.PI / 2
  // Conical dark-slate roof + tiny brass finial.
  addOwnedCone(m, staticPart, 0.68, 0.88, 14, '#384b61', [0, 4.46, 0])
  m.ball(staticPart, '#e5b858', [0, 4.94, 0], [0.1, 0.1, 0.1])
  // Arched little wooden door facing the path.
  m.box(staticPart, '#8b5e3c', [0, 0.72, 0.78], [0.42, 0.72, 0.14], 0.04)

  // Glowing lantern room + rotating golden beacon beam.
  const lanternMat = new MeshBasicMaterial({ color: '#ffea9a', transparent: true, opacity: 0.72 })
  const lantern = m.mesh(root, new CylinderGeometry(0.4, 0.4, 0.66, 12), lanternMat, [0, 3.68, 0])
  lantern.castShadow = false
  lantern.userData.keepColor = true
  glows.push({ mat: lanternMat, dayOpacity: 0.62, nightOpacity: 0.98, phase: 0.9 })

  const beaconPivot = group(root, 0, 3.72, 0)
  beaconPivot.userData.dynamic = true
  const beaconMat = featherLightShell(new MeshBasicMaterial({ color: '#ffe484', vertexColors: true, transparent: true, opacity: 0.03, side: DoubleSide, depthWrite: false }), 1.5)
  const beamGeo = new ConeGeometry(0.92, 4.6, 16, 1, true)
  beamGeo.rotateZ(Math.PI / 2)
  beamGeo.translate(2.4, 0, 0)
  // Soft beam: alpha fades from the lantern (x≈0.1) to 0 at the open end (x≈4.7).
  bakeBeamFade(beamGeo, [1, 1, 1], x => (x - 0.1) / 4.6, 1.4)
  const beamMesh = new Mesh(beamGeo, beaconMat)
  beamMesh.castShadow = beamMesh.receiveShadow = false
  beamMesh.userData.keepColor = true
  beaconPivot.add(beamMesh)
  glows.push({ mat: beaconMat, dayOpacity: 0.03, nightOpacity: 0.11, phase: 0.9 })

  // Wooden paper-plane launch deck + hero folded plane + windsock mast.
  const deck = group(staticPart, 1.95, 0.18, 0.65)
  m.box(deck, '#c69260', [0, 0, 0], [2.1, 0.16, 1.45], 0.04)
  for (const sx of [-0.85, 0.85]) {
    for (const sz of [-0.55, 0.55])
      m.box(deck, '#7c5238', [sx, -0.22, sz], [0.14, 0.42, 0.14])
  }
  // Brass launch rails.
  m.beam(deck, '#c69a4b', [-0.72, 0.14, -0.18], [0.68, 0.48, -0.18], 0.025)
  m.beam(deck, '#c69a4b', [-0.72, 0.14, 0.18], [0.68, 0.48, 0.18], 0.025)
  // Crate of mini paper planes.
  m.box(deck, '#b27850', [-0.62, 0.24, 0.44], [0.46, 0.34, 0.36], 0.02)

  // Hero floating folded 3D paper airplane on launch rails.
  const planeGroup = group(root, 1.98, 0.66, 0.65)
  planeGroup.userData.dynamic = true
  planeGroup.rotation.set(0.06, 0.1, 0.22)
  const wingL = m.box(planeGroup, '#ffffff', [0, 0, -0.16], [1.05, 0.035, 0.36], 0.01)
  wingL.rotation.x = 0.28
  const wingR = m.box(planeGroup, '#ffffff', [0, 0, 0.16], [1.05, 0.035, 0.36], 0.01)
  wingR.rotation.x = -0.28
  m.box(planeGroup, '#67b8f5', [0.02, -0.06, 0], [0.95, 0.14, 0.035])
  m.batch(planeGroup)

  // Windsock mast + gently swaying striped cone.
  addOwnedCylinder(m, staticPart, 0.04, 0.055, 2.2, 8, '#e8ecf2', [2.85, 1.1, -0.05])
  const windsockPivot = group(root, 2.85, 2.15, -0.05)
  windsockPivot.userData.dynamic = true
  const sockGeo1 = new CylinderGeometry(0.16, 0.13, 0.34, 10)
  sockGeo1.rotateZ(Math.PI / 2)
  const sockGeo2 = new CylinderGeometry(0.13, 0.1, 0.32, 10)
  sockGeo2.rotateZ(Math.PI / 2)
  const sockGeo3 = new CylinderGeometry(0.1, 0.075, 0.28, 10)
  sockGeo3.rotateZ(Math.PI / 2)
  m.mesh(windsockPivot, sockGeo1, '#e85b48', [0.22, 0, 0]).userData.ownedGeo = true
  m.mesh(windsockPivot, sockGeo2, '#fffdf6', [0.54, 0, 0]).userData.ownedGeo = true
  m.mesh(windsockPivot, sockGeo3, '#e85b48', [0.84, 0, 0]).userData.ownedGeo = true
  m.batch(windsockPivot)

  m.batch(staticPart)
  disableShadowOnMobile(root, mobile)
  return { beaconPivot, windsockPivot, planeGroup }
}

function buildCloudSwingVignette(
  m: Models,
  parent: Group,
  glows: GlowEntry[],
  mobile: boolean,
) {
  const spot = meadowDecorSpots[2]
  const root = group(parent, spot.x, ground(spot.x, spot.z) - 0.05, spot.z)
  root.name = 'MeadowCloudSwing'
  root.rotation.y = -2.15

  const staticPart = group(root)
  // Warm wooden A-frame swing set.
  for (const side of [-1, 1]) {
    const sx = side * 1.25
    m.beam(staticPart, '#8c5e3c', [sx, 0, -0.82], [sx, 2.55, 0], 0.085)
    m.beam(staticPart, '#8c5e3c', [sx, 0, 0.82], [sx, 2.55, 0], 0.085)
    m.beam(staticPart, '#b27c52', [sx, 0.88, -0.52], [sx, 0.88, 0.52], 0.05)
  }
  m.beam(staticPart, '#7c5238', [-1.42, 2.55, 0], [1.42, 2.55, 0], 0.1)

  // Swinging fluffy white cloud cushion seat!
  const swingPivot = group(root, 0, 2.55, 0)
  swingPivot.userData.dynamic = true
  for (const side of [-1, 1])
    m.beam(swingPivot, '#f1dfc2', [side * 0.56, 0, 0], [side * 0.56, -1.86, 0], 0.022)
  m.ball(swingPivot, '#fffdf8', [0, -1.88, 0], [0.58, 0.24, 0.34])
  m.ball(swingPivot, '#fffdf8', [-0.46, -1.86, 0.04], [0.34, 0.22, 0.28])
  m.ball(swingPivot, '#fffdf8', [0.46, -1.86, -0.02], [0.34, 0.22, 0.28])
  m.ball(swingPivot, '#78c3f7', [-0.56, -1.62, 0], [0.09, 0.06, 0.09])
  m.ball(swingPivot, '#78c3f7', [0.56, -1.62, 0], [0.09, 0.06, 0.09])
  m.batch(swingPivot)

  // Brass & cream stargazing telescope on wooden tripod.
  const tx = -2.05
  const tz = 0.55
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4
    m.beam(staticPart, '#7c5238', [tx, 1.12, tz], [tx + Math.cos(a) * 0.48, 0, tz + Math.sin(a) * 0.48], 0.04)
  }
  const tube = group(staticPart, tx, 1.24, tz)
  tube.rotation.set(-0.46, 0.32, 0)
  addOwnedCylinder(m, tube, 0.11, 0.085, 1.08, 12, '#fff5e4', [0, 0, 0]).rotation.x = Math.PI / 2
  addOwnedCylinder(m, tube, 0.125, 0.125, 0.14, 12, '#c69a4b', [0, 0, 0.48]).rotation.x = Math.PI / 2
  addOwnedCylinder(m, tube, 0.095, 0.095, 0.12, 12, '#c69a4b', [0, 0, -0.46]).rotation.x = Math.PI / 2
  m.batch(tube)

  // Cozy checkered picnic mat + glowing lantern + sketchbook.
  m.box(staticPart, '#d9e8fa', [1.85, 0.03, 0.72], [1.25, 0.04, 1.05], 0.015)
  m.box(staticPart, '#f7c9b8', [1.85, 0.055, 0.72], [0.55, 0.01, 1.05])
  m.box(staticPart, '#fffdf6', [1.62, 0.09, 0.65], [0.34, 0.04, 0.44], 0.01)
  const lampMat = new MeshBasicMaterial({ color: '#ffd97a', transparent: true, opacity: 0.68 })
  const lamp = m.mesh(root, new CylinderGeometry(0.11, 0.13, 0.26, 10), lampMat, [2.16, 0.18, 0.56])
  lamp.castShadow = false
  lamp.userData.keepColor = true
  glows.push({ mat: lampMat, dayOpacity: 0.5, nightOpacity: 0.98, phase: 1.3 })

  m.batch(staticPart)
  disableShadowOnMobile(root, mobile)
  return swingPivot
}

function buildSignpostAndBench(
  m: Models,
  parent: Group,
  mobile: boolean,
) {
  // Cute 3-way signpost crowned with a puffy 3D white cloud.
  const signSpot = meadowDecorSpots[3]
  const signRoot = group(parent, signSpot.x, ground(signSpot.x, signSpot.z) - 0.06, signSpot.z)
  signRoot.name = 'MeadowSignpost'
  addOwnedCylinder(m, signRoot, 0.095, 0.12, 2.25, 10, '#8c5e3c', [0, 1.12, 0])
  const arrowOpts = { left: -0.58, neck: 0.36, tip: 0.72, shaft: 0.16, head: 0.22, depth: 0.09, radius: 0.03, bevel: 0.012 }
  const plank1 = m.mesh(signRoot, roundedArrow(arrowOpts), '#e87860', [0.05, 1.82, 0.05])
  plank1.rotation.y = -0.62
  plank1.userData.ownedGeo = true
  const plank2 = m.mesh(signRoot, roundedArrow(arrowOpts), '#58b4e8', [0.02, 1.46, 0.04])
  plank2.rotation.y = 0.52
  plank2.userData.ownedGeo = true
  const plank3 = m.mesh(signRoot, roundedArrow(arrowOpts), '#e0b04e', [-0.04, 1.1, -0.02])
  plank3.rotation.y = Math.PI - 0.08
  plank3.userData.ownedGeo = true
  // Tiny fluffy cloud ornament on top.
  m.ball(signRoot, '#fffdf8', [0, 2.38, 0], [0.26, 0.18, 0.2])
  m.ball(signRoot, '#fffdf8', [-0.2, 2.32, 0.02], [0.16, 0.14, 0.16])
  m.ball(signRoot, '#fffdf8', [0.2, 2.32, -0.02], [0.16, 0.14, 0.16])
  m.batch(signRoot)
  disableShadowOnMobile(signRoot, mobile)

  // Cloud-puff garden bench overlooking the north slope.
  const benchSpot = meadowDecorSpots[4]
  const benchRoot = group(parent, benchSpot.x, ground(benchSpot.x, benchSpot.z) - 0.05, benchSpot.z)
  benchRoot.name = 'MeadowCloudBench'
  benchRoot.rotation.y = -0.45
  m.box(benchRoot, '#c89260', [0, 0.42, 0], [1.72, 0.11, 0.62], 0.04)
  for (const sx of [-0.66, 0.66]) {
    m.box(benchRoot, '#7c5238', [sx, 0.2, 0], [0.14, 0.42, 0.54], 0.03)
    m.box(benchRoot, '#7c5238', [sx, 0.62, -0.22], [0.12, 0.48, 0.12], 0.03)
  }
  // Sculpted cloud backrest puffs.
  m.ball(benchRoot, '#fffdf8', [0, 0.88, -0.24], [0.54, 0.28, 0.16])
  m.ball(benchRoot, '#fffdf8', [-0.48, 0.82, -0.24], [0.34, 0.24, 0.15])
  m.ball(benchRoot, '#fffdf8', [0.48, 0.82, -0.24], [0.34, 0.24, 0.15])
  // Tiny potted sunflower beside bench.
  addOwnedCylinder(m, benchRoot, 0.18, 0.13, 0.26, 10, '#c86a42', [1.18, 0.13, 0.08])
  m.beam(benchRoot, '#5ea14a', [1.18, 0.26, 0.08], [1.18, 0.64, 0.08], 0.024)
  m.ball(benchRoot, '#ffda4f', [1.18, 0.68, 0.08], [0.16, 0.16, 0.07])
  m.ball(benchRoot, '#7c4c2a', [1.18, 0.68, 0.12], [0.08, 0.08, 0.05])
  // Cute tiny paper crane resting on the bench seat.
  m.ball(benchRoot, '#ffffff', [-0.42, 0.54, 0.06], [0.09, 0.06, 0.09])
  m.box(benchRoot, '#ffffff', [-0.42, 0.58, 0.06], [0.28, 0.02, 0.08], 0.008)
  m.batch(benchRoot)
  disableShadowOnMobile(benchRoot, mobile)
}

export function makeMeadowDecor(m: Models, root: Group, quality: QualityProfile = desktopQuality) {
  const mobile = quality.mobile
  const decor = group(root)
  decor.name = 'MeadowDecor'

  const swayNodes: SwayNode[] = []
  const glows: GlowEntry[] = []

  const foliage = makeFoliage(mobile)
  // Sculpted 3D trees replacing flat billboard trees across the playable meadow.
  for (let i = 0; i < TREE_PLACEMENTS.length; i++) {
    const spec = TREE_PLACEMENTS[i]
    if (mobile && !spec.mobileKeep)
      continue
    const tree = group(decor, spec.x, ground(spec.x, spec.z) - 0.12, spec.z)
    tree.rotation.y = spec.yaw
    tree.scale.setScalar(spec.scale)
    tree.updateMatrix()
    const crown = group(tree)
    crown.userData.dynamic = true
    foliage.plant(tree, crown, spec.kind)
    swayNodes.push({ node: crown, phase: i * 1.13, amp: spec.kind === 'peach' ? 0.028 : 0.022, speed: 1.1 + (i % 4) * 0.12 })
  }

  // Falling pink blossom petals drifting around the hero 3D peach tree.
  const petalCount = mobile ? 12 : 24
  const petalRng = randomSource(202702)
  const petalData = Array.from({ length: petalCount }, () => ({
    angle: petalRng() * Math.PI * 2,
    radius: 0.7 + petalRng() * 2.4,
    phase: petalRng(),
    speed: 0.12 + petalRng() * 0.1,
    scale: 0.7 + petalRng() * 0.7,
    rotOffset: petalRng() * Math.PI * 2,
  }))
  const petalGeo = new PlaneGeometry(0.14, 0.1)
  const petalMat = new MeshBasicMaterial({ color: '#ffc6da', side: DoubleSide, transparent: true, opacity: 0.9 })
  const petalMesh = new InstancedMesh(petalGeo, petalMat, petalCount)
  petalMesh.name = 'PeachPetals'
  petalMesh.castShadow = petalMesh.receiveShadow = false
  petalMesh.frustumCulled = false
  petalMesh.userData.keepColor = true
  petalMesh.userData.dynamic = true
  decor.add(petalMesh)

  // Four handcrafted, personally meaningful 3D vignettes.
  buildCampVignette(m, decor, glows, mobile)
  const { beaconPivot, windsockPivot, planeGroup } = buildLighthouseVignette(m, decor, glows, mobile)
  const swingPivot = buildCloudSwingVignette(m, decor, glows, mobile)
  buildSignpostAndBench(m, decor, mobile)

  const peachBaseX = landmarks[2].x
  const peachBaseY = ground(landmarks[2].x, landmarks[2].z)
  const peachBaseZ = landmarks[2].z
  const tmpObj = new Object3D()

  function updatePetals(t: number, reduced: boolean) {
    for (let i = 0; i < petalCount; i++) {
      const p = petalData[i]
      const life = reduced ? p.phase : (p.phase + t * p.speed) % 1
      const spiral = p.angle + (reduced ? 0 : t * 0.45 + life * 1.4)
      const r = p.radius + (reduced ? 0 : Math.sin(t * 0.9 + p.rotOffset) * 0.35)
      const px = peachBaseX + Math.cos(spiral) * r
      const py = peachBaseY + 4.4 - life * 4.1
      const pz = peachBaseZ + Math.sin(spiral) * r
      tmpObj.position.set(px, py, pz)
      tmpObj.rotation.set(
        p.rotOffset + (reduced ? 0 : t * 1.2),
        p.rotOffset + (reduced ? 0 : t * 0.9),
        p.rotOffset * 0.5,
      )
      const fadeScale = reduced ? p.scale : p.scale * smooth(Math.min(life / 0.12, (1 - life) / 0.18))
      tmpObj.scale.setScalar(Math.max(0.01, fadeScale))
      tmpObj.updateMatrix()
      petalMesh.setMatrixAt(i, tmpObj.matrix)
    }
    petalMesh.instanceMatrix.needsUpdate = true
  }

  // Initialize static pose so initial frames & reduced-motion tests are exact.
  updatePetals(0, true)
  let reducedApplied = true
  let lastT = 0
  let lastPetalT = 0
  let nightBlend = 0

  return (t: number, game: Journey, _reveal: number, reduced: boolean) => {
    const nightTarget = Number(game.nightMode)
    if (reduced || game.time === 0 || t < lastT) {
      nightBlend = nightTarget
      lastT = t
      lastPetalT = t
    }
    else {
      const dt = Math.min(0.1, t - lastT)
      lastT = t
      nightBlend += (nightTarget - nightBlend) * Math.min(1, dt * 2.8)
    }

    foliage.uWind.value = reduced ? 0 : t
    foliage.uNight.value = nightBlend
    if (reduced) {
      if (!reducedApplied) {
        for (const s of swayNodes)
          s.node.rotation.z = 0
        swingPivot.rotation.x = 0
        windsockPivot.rotation.y = 0
        beaconPivot.rotation.y = 0
        planeGroup.position.y = 0.66
        updatePetals(0, true)
        reducedApplied = true
      }
    }
    else {
      reducedApplied = false
      for (const s of swayNodes)
        s.node.rotation.z = Math.sin(t * s.speed + s.phase) * s.amp
      swingPivot.rotation.x = Math.sin(t * 1.15) * 0.14
      windsockPivot.rotation.y = Math.sin(t * 1.8) * 0.24
      beaconPivot.rotation.y = t * 0.72
      planeGroup.position.y = 0.66 + Math.sin(t * 1.6) * 0.06
      const farFromPeach = mobile && Math.hypot(game.x - peachBaseX, game.z - peachBaseZ) > 18
      if (!farFromPeach || t === 0 || t - lastPetalT >= 0.032) {
        lastPetalT = t
        updatePetals(t, false)
      }
    }

    for (const g of glows) {
      const base = g.dayOpacity + (g.nightOpacity - g.dayOpacity) * nightBlend
      const pulse = reduced ? 0 : Math.sin(t * 2.4 + g.phase) * 0.05
      g.mat.opacity = Math.max(0.02, Math.min(1, base + pulse))
    }
  }
}
