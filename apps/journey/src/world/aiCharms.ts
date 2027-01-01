import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { Color, CylinderGeometry, ExtrudeGeometry, MeshBasicMaterial, Shape } from 'three'
import { smooth } from '../game/level'
import { mergeStaticMeshesByMaterial } from './batch'
import { colorGeometryGradient, shinyMaterial, trim, eggTurn as turn } from './eggMaterial'
import { group } from './models'
import { panel, starGeometry } from './parts'

export type AiLogoKind = 'codex' | 'claude' | 'gemini'

function buildGrassNest(m: Models, parent: Group, radius: number) {
  const nest = group(parent)
  const shades = ['#5ca646', '#79c452', '#92d864']
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * turn + (i % 2 ? 0.14 : -0.1)
    const dist = radius * (0.72 + (i % 2) * 0.22)
    const h = 0.14 + (i % 3) * 0.045
    const blade = m.mesh(
      nest,
      panel([[-0.032, 0], [0, h], [0.032, 0]], 0.014),
      shades[i % shades.length],
      [Math.cos(a) * dist, 0.01, Math.sin(a) * dist * 0.65],
    )
    blade.rotation.set(Math.sin(a) > 0 ? 0.28 : -0.2, -a + Math.PI / 2, (i % 2 ? 1 : -1) * 0.24)
  }
  m.ball(nest, '#d9d3c5', [-radius * 0.58, 0.02, radius * 0.42], [0.048, 0.022, 0.04], true)
  // Tiny cream wildflower beside the blades.
  m.beam(nest, '#5ca646', [radius * 0.62, 0, radius * 0.34], [radius * 0.68, 0.11, radius * 0.34], 0.008)
  m.ball(nest, '#fffdf4', [radius * 0.68, 0.115, radius * 0.34], [0.026, 0.018, 0.022], true)
  m.ball(nest, '#ffd85e', [radius * 0.68, 0.128, radius * 0.35], [0.011, 0.009, 0.01], true)
  m.batch(nest)
}

function buildCodexEmblem(m: Models, parent: Group) {
  const mark = group(parent)
  // 6-lobed scalloped rosette matching assets/codex.svg vertical lavender -> indigo -> sky gradient.
  const shape = new Shape()
  const samples = 72
  const baseR = 0.165
  const lobeAmp = 0.042
  for (let i = 0; i <= samples; i++) {
    const a = (i / samples) * turn
    const r = baseR + lobeAmp * Math.abs(Math.sin(3 * a))
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0)
      shape.moveTo(x, y)
    else
      shape.lineTo(x, y)
  }
  shape.closePath()
  const geo = new ExtrudeGeometry(shape, { depth: 0.056, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 })
  geo.translate(0, 0, -0.028)
  const top = new Color('#c4b5fd')
  const mid = new Color('#818cf8')
  const bot = new Color('#38bdf8')
  colorGeometryGradient(geo, (_x, y, out) => {
    const t = Math.max(0, Math.min(1, (y + 0.21) / 0.42))
    if (t > 0.5)
      out.copy(mid).lerp(top, (t - 0.5) * 2)
    else
      out.copy(bot).lerp(mid, t * 2)
  })
  const shellMat = shinyMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.08,
    emissive: '#2e3660',
    emissiveIntensity: 0.16,
  }, m.mobile)
  m.mesh(mark, geo, shellMat, [0, 0, 0])

  // Dark navy circular inset center.
  m.mesh(mark, new CylinderGeometry(0.118, 0.118, 0.018, 24), '#242938', [0, 0, 0.036]).rotation.x = Math.PI / 2

  // Glowing `>_` terminal prompt on the front face.
  const promptMat = new MeshBasicMaterial({ color: '#e8f5ff' })
  m.beam(mark, promptMat, [-0.068, 0.046, 0.05], [-0.016, 0.004, 0.05], 0.011)
  m.beam(mark, promptMat, [-0.068, -0.038, 0.05], [-0.016, 0.004, 0.05], 0.011)
  m.box(mark, promptMat, [0.038, -0.038, 0.05], [0.072, 0.02, 0.01], 0.004)
  mergeStaticMeshesByMaterial(mark)
  trim(mark, true)
  return {
    node: mark,
    updateGlow: (boost: number) => {
      shellMat.emissiveIntensity = 0.16 + 0.28 * boost
    },
  }
}

function buildClaudeEmblem(m: Models, parent: Group) {
  const mark = group(parent)
  // Terracotta starburst matching Claude's official #D97757 mark.
  const burstMat = shinyMaterial({
    color: '#d97757',
    emissive: '#6e2e1a',
    emissiveIntensity: 0.15,
    roughness: 0.38,
    metalness: 0.06,
  }, m.mobile)
  const center = m.mesh(mark, new CylinderGeometry(0.068, 0.068, 0.052, 20), burstMat, [0, 0, 0])
  center.rotation.x = Math.PI / 2
  center.userData.ownedGeo = true
  m.ball(mark, '#f0a384', [0, 0, 0.024], [0.036, 0.036, 0.016])
  const rayOffsets = [0.02, -0.05, 0.06, -0.03, 0.04, -0.06, 0.01, -0.04, 0.05, -0.02, 0.04, -0.05]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * turn + rayOffsets[i]
    const len = i % 2 === 0 ? 0.195 : 0.145
    const w = i % 2 === 0 ? 0.032 : 0.026
    const ray = m.mesh(
      mark,
      panel([[0, -w * 0.55], [len, -w * 0.32], [len + 0.016, 0], [len, w * 0.32], [0, w * 0.55]], 0.044),
      burstMat,
      [0, 0, -0.022],
    )
    ray.rotation.z = a
    ray.userData.ownedGeo = true
  }
  mergeStaticMeshesByMaterial(mark)
  trim(mark, true)
  return {
    node: mark,
    updateGlow: (boost: number) => {
      burstMat.emissiveIntensity = 0.15 + 0.32 * boost
    },
  }
}

function buildGeminiEmblem(m: Models, parent: Group) {
  const mark = group(parent)
  // 2025-2026 Google 4-color concave-waist sparkle.
  const shape = new Shape()
  const outer = 0.23
  const waist = 0.042
  shape.moveTo(0, outer)
  shape.quadraticCurveTo(waist, waist, outer, 0)
  shape.quadraticCurveTo(waist, -waist, 0, -outer)
  shape.quadraticCurveTo(-waist, -waist, -outer, 0)
  shape.quadraticCurveTo(-waist, waist, 0, outer)
  shape.closePath()
  const geo = new ExtrudeGeometry(shape, { depth: 0.052, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 })
  geo.translate(0, 0, -0.026)
  const red = new Color('#ea4335')
  const yellow = new Color('#fbbc05')
  const green = new Color('#34a853')
  const blue = new Color('#4285f4')
  colorGeometryGradient(geo, (x, y, out) => {
    const nx = Math.max(-1, Math.min(1, x / outer))
    const ny = Math.max(-1, Math.min(1, y / outer))
    const rightWeight = Math.max(0, Math.min(1, (nx + 0.15) * 1.15))
    const leftBlend = ny >= 0
      ? new Color().copy(yellow).lerp(red, Math.min(1, ny * 1.35 + 0.15))
      : new Color().copy(yellow).lerp(green, Math.min(1, -ny * 1.35 + 0.15))
    out.copy(leftBlend).lerp(blue, rightWeight)
  })
  const starMat = shinyMaterial({
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.08,
    emissive: '#1e3a6e',
    emissiveIntensity: 0.16,
  }, m.mobile)
  m.mesh(mark, geo, starMat, [0, 0, 0])

  // Tiny companion pale-blue mini sparkle orbiting gently.
  const miniGeo = new ExtrudeGeometry(shape, { depth: 0.02, curveSegments: 8, bevelEnabled: false })
  miniGeo.translate(0, 0, -0.01)
  const miniMat = new MeshBasicMaterial({ color: '#7cc2ff' })
  const mini = m.mesh(mark, miniGeo, miniMat, [0.18, 0.16, 0.02], [0.24, 0.24, 0.45])
  trim(mark, true)
  return {
    node: mark,
    mini,
    updateGlow: (boost: number, t: number) => {
      starMat.emissiveIntensity = 0.16 + 0.34 * boost
      const a = t * 1.35 + 0.7
      mini.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.2 + 0.06, 0.03)
      mini.rotation.z = t * 1.2
    },
  }
}

export function buildAiGrassCharm(m: Models, parent: Group, kind: AiLogoKind, scale = 1): (p: number, t: number, game: Journey) => void {
  const holder = group(parent)
  holder.scale.setScalar(scale)
  buildGrassNest(m, holder, 0.22)
  const badge = group(holder, 0, 0.32, 0.02)
  const built = kind === 'codex'
    ? buildCodexEmblem(m, badge)
    : kind === 'claude'
      ? buildClaudeEmblem(m, badge)
      : buildGeminiEmblem(m, badge)
  const phase = kind === 'codex' ? 0 : kind === 'claude' ? 2.1 : 4.2
  return (p: number, t: number, game: Journey) => {
    const hop = p > 0 ? Math.sin(Math.PI * p) : 0
    badge.position.y = 0.32 + 0.028 * Math.sin(t * 2.1 + phase) + 0.12 * hop
    badge.rotation.y = 0.18 * Math.sin(t * 1.15 + phase) + (p > 0 ? turn * smooth(1 - p) : 0)
    if (kind === 'claude')
      badge.rotation.z = t * 0.28 + 0.16 * hop
    else
      badge.rotation.z = 0.05 * Math.sin(t * 1.6 + phase)
    const boost = Math.min(1, p * 0.9 + (game.nightMode ? 0.55 : 0))
    built.updateGlow(boost, t)
  }
}

export function aiCodexClaude(m: Models, root: Group) {
  const nest = group(root)
  // Lush double grass bed holding Codex (left) and Claude (right).
  buildGrassNest(m, nest, 0.38)
  const codexRoot = group(root, -0.22, 0.02, 0.02)
  const claudeRoot = group(root, 0.22, 0.04, -0.02)
  const updateCodex = buildAiGrassCharm(m, codexRoot, 'codex', 0.92)
  const updateClaude = buildAiGrassCharm(m, claudeRoot, 'claude', 0.92)

  // Three tiny cyan/gold sparkle motes rising when poked.
  const motes = group(root)
  const moteGeo = starGeometry(4)
  const sparkles = ['#7ce8ff', '#ffd966', '#c4b5fd'].map((color, i) =>
    m.mesh(motes, moteGeo, new MeshBasicMaterial({ color }), [(i - 1) * 0.22, 0.58, 0.08]),
  )
  trim(motes, true)
  return (p: number, t: number, game: Journey) => {
    updateCodex(p, t, game)
    updateClaude(p, t + 0.4, game)
    sparkles.forEach((star, i) => {
      const burst = p > 0 ? Math.sin(Math.PI * smooth((1 - p - i * 0.08) / 0.72)) : 0
      star.visible = burst > 0.02
      star.position.y = 0.52 + burst * (0.28 + i * 0.06)
      star.scale.setScalar(burst * 0.056)
      star.rotation.z = t * 2 + i
    })
  }
}

export function aiGemini(m: Models, root: Group) {
  buildGrassNest(m, root, 0.3)
  const starRoot = group(root, 0, 0.04, 0)
  const updateGemini = buildAiGrassCharm(m, starRoot, 'gemini', 1.05)

  const motes = group(root)
  const moteGeo = starGeometry(4)
  const sparkles = ['#ea4335', '#fbbc05', '#4285f4'].map((color, i) =>
    m.mesh(motes, moteGeo, new MeshBasicMaterial({ color }), [(i - 1) * 0.2, 0.6, 0.08]),
  )
  trim(motes, true)
  return (p: number, t: number, game: Journey) => {
    updateGemini(p, t, game)
    sparkles.forEach((star, i) => {
      const burst = p > 0 ? Math.sin(Math.PI * smooth((1 - p - i * 0.08) / 0.72)) : 0
      star.visible = burst > 0.02
      star.position.y = 0.56 + burst * (0.28 + i * 0.05)
      star.scale.setScalar(burst * 0.058)
      star.rotation.z = t * 2.2 + i
    })
  }
}
