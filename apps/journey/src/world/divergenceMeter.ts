import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import {
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
} from 'three'
import { divergenceMeterSpot, ground, smooth } from '../game/level'
import { mergeStaticMeshesByMaterial } from './batch'
import { group } from './models'

const tubeCount = 8
const tubeSpacing = 0.14
const tubeStartX = -((tubeCount - 1) * tubeSpacing) / 2
const canvasWidth = 512
const canvasHeight = 128

function drawDigits(ctx: CanvasRenderingContext2D, text: string, surge: number) {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight)
  const cellWidth = canvasWidth / tubeCount

  for (let i = 0; i < tubeCount; i++) {
    const cx = cellWidth * (i + 0.5)
    const cy = canvasHeight * 0.52

    // Subtle dark mesh cathode background inside each tube.
    const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, cellWidth * 0.52)
    bg.addColorStop(0, `rgba(255, 130, 32, ${(0.22 + surge * 0.24).toFixed(3)})`)
    bg.addColorStop(0.55, `rgba(110, 42, 10, ${(0.18 + surge * 0.14).toFixed(3)})`)
    bg.addColorStop(1, 'rgba(30, 18, 12, 0)')
    ctx.fillStyle = bg
    ctx.fillRect(i * cellWidth, 0, cellWidth, canvasHeight)

    const ch = text[i] ?? ' '
    if (ch === ' ')
      continue

    if (ch === '.') {
      const dotX = cx
      const dotY = cy + 28
      ctx.save()
      ctx.shadowColor = '#ff5e0e'
      ctx.shadowBlur = 14 + surge * 10
      ctx.fillStyle = '#ff9c38'
      ctx.beginPath()
      ctx.arc(dotX, dotY, 7.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 5
      ctx.fillStyle = '#fff2c6'
      ctx.beginPath()
      ctx.arc(dotX, dotY, 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      continue
    }

    ctx.save()
    ctx.font = '600 72px ui-monospace, "SF Mono", Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // Outer amber glow.
    ctx.shadowColor = '#ff5e0e'
    ctx.shadowBlur = 18 + surge * 14
    ctx.strokeStyle = 'rgba(255, 110, 24, 0.85)'
    ctx.lineWidth = 4.5
    ctx.strokeText(ch, cx, cy)

    // Warm orange body.
    ctx.shadowBlur = 8 + surge * 6
    ctx.fillStyle = '#ff9c38'
    ctx.fillText(ch, cx, cy)

    // Bright incandescent core.
    ctx.shadowBlur = 0
    ctx.fillStyle = '#fff2c6'
    ctx.fillText(ch, cx, cy)
    ctx.restore()
  }
}

function createHaloTexture() {
  if (typeof document === 'undefined')
    return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx)
    return null
  const grad = ctx.createRadialGradient(128, 64, 12, 128, 64, 116)
  grad.addColorStop(0, 'rgba(255, 160, 56, 0.58)')
  grad.addColorStop(0.45, 'rgba(255, 110, 24, 0.24)')
  grad.addColorStop(1, 'rgba(255, 90, 16, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 128)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function makeDivergenceMeter(m: Models, root: Group) {
  const meterRoot = group(
    root,
    divergenceMeterSpot.x,
    ground(divergenceMeterSpot.x, divergenceMeterSpot.z),
    divergenceMeterSpot.z,
  )
  meterRoot.name = 'DivergenceMeter'
  meterRoot.rotation.y = -0.52

  // Vintage tripod pedestal.
  const stand = group(meterRoot)
  m.mesh(stand, new CylinderGeometry(0.18, 0.24, 0.06, 16), '#3a414b', [0, 0.03, 0])
  m.mesh(stand, new CylinderGeometry(0.055, 0.072, 0.78, 12), '#3a414b', [0, 0.43, 0])
  m.mesh(stand, new CylinderGeometry(0.09, 0.09, 0.07, 14), '#c69a4b', [0, 0.24, 0])
  m.mesh(stand, new CylinderGeometry(0.085, 0.095, 0.06, 14), '#c69a4b', [0, 0.8, 0])
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 + 0.35
    const footX = Math.cos(angle) * 0.34
    const footZ = Math.sin(angle) * 0.34
    m.beam(stand, '#6b533b', [0, 0.28, 0], [footX, 0.02, footZ], 0.024)
    m.ball(stand, '#c69a4b', [footX, 0.025, footZ], [0.032, 0.025, 0.032])
  }
  m.batch(stand)

  // Tilted bakelite/gunmetal head chassis.
  const head = group(meterRoot, 0, 0.88, 0)
  head.rotation.x = -0.14

  const chassis = group(head)
  m.box(chassis, '#252a32', [0, 0, 0], [1.26, 0.22, 0.34], 0.03)
  m.box(chassis, '#c69a4b', [0, 0.098, 0.148], [1.18, 0.024, 0.022], 0.008)
  m.box(chassis, '#c69a4b', [0, -0.072, 0.158], [1.14, 0.018, 0.018], 0.006)
  // Corner brass screws on the front plate.
  for (const sx of [-0.57, 0.57]) {
    for (const sy of [-0.068, 0.068])
      m.ball(chassis, '#c69a4b', [sx, sy, 0.168], [0.016, 0.016, 0.012])
  }
  // Side rotary knob.
  m.mesh(chassis, new CylinderGeometry(0.038, 0.044, 0.06, 12), '#c69a4b', [0.65, 0, 0]).rotation.z = Math.PI / 2
  m.mesh(chassis, new CylinderGeometry(0.022, 0.022, 0.024, 10), '#1a1e24', [0.682, 0, 0]).rotation.z = Math.PI / 2
  // 8 ceramic sockets.
  for (let i = 0; i < tubeCount; i++) {
    const tx = tubeStartX + i * tubeSpacing
    m.mesh(chassis, new CylinderGeometry(0.056, 0.06, 0.04, 14), '#1a1e24', [tx, 0.115, 0])
  }
  m.batch(chassis)

  // Emissive glass tubes & inner amber glow cores (exempt from palette desaturation).
  const tubes = group(head)
  tubes.userData.keepColor = true

  const glassGeo = new CylinderGeometry(0.048, 0.048, 0.24, 14)
  const domeGeo = new SphereGeometry(0.048, 12, 8)
  const pipGeo = new CylinderGeometry(0.006, 0.011, 0.022, 8)
  const coreGeo = new CylinderGeometry(0.022, 0.022, 0.16, 10)

  const glassMat = new MeshLambertMaterial({
    color: '#ffd9a8',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  })
  const coreMat = new MeshBasicMaterial({
    color: '#ff8a2a',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })

  for (let i = 0; i < tubeCount; i++) {
    const tx = tubeStartX + i * tubeSpacing
    const body = new Mesh(glassGeo, glassMat)
    body.position.set(tx, 0.23, 0)
    body.castShadow = body.receiveShadow = false
    body.renderOrder = 4
    tubes.add(body)

    const dome = new Mesh(domeGeo, glassMat)
    dome.position.set(tx, 0.35, 0)
    dome.scale.set(1, 0.62, 1)
    dome.castShadow = dome.receiveShadow = false
    dome.renderOrder = 4
    tubes.add(dome)

    const pip = new Mesh(pipGeo, glassMat)
    pip.position.set(tx, 0.388, 0)
    pip.castShadow = pip.receiveShadow = false
    pip.renderOrder = 4
    tubes.add(pip)

    const core = new Mesh(coreGeo, coreMat)
    core.position.set(tx, 0.225, -0.008)
    core.castShadow = core.receiveShadow = false
    core.renderOrder = 2
    tubes.add(core)
  }
  mergeStaticMeshesByMaterial(tubes)
  glassGeo.dispose()
  domeGeo.dispose()
  pipGeo.dispose()
  coreGeo.dispose()

  // Dynamic CanvasTexture digit plane inside the 8 tubes.
  let canvasCtx: CanvasRenderingContext2D | null = null
  let digitTexture: CanvasTexture | null = null
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = canvasWidth
    canvas.height = canvasHeight
    canvasCtx = canvas.getContext('2d')
    if (canvasCtx) {
      drawDigits(canvasCtx, '1.048596', 0)
      digitTexture = new CanvasTexture(canvas)
      digitTexture.colorSpace = SRGBColorSpace
      digitTexture.anisotropy = 4
    }
  }

  const digitMat = new MeshBasicMaterial({
    color: digitTexture ? '#ffffff' : '#ff9c38',
    ...(digitTexture ? { map: digitTexture } : {}),
    transparent: true,
    opacity: digitTexture ? 1 : 0.72,
    depthWrite: false,
    side: DoubleSide,
  })
  if (digitTexture)
    digitMat.addEventListener('dispose', () => digitTexture.dispose())
  const digitPlane = new Mesh(new PlaneGeometry(1.12, 0.22), digitMat)
  digitPlane.position.set(0, 0.23, 0.008)
  digitPlane.castShadow = digitPlane.receiveShadow = false
  digitPlane.renderOrder = 3
  digitPlane.userData.keepColor = true
  tubes.add(digitPlane)

  // Soft warm amber halo behind the tube bank.
  const haloTexture = createHaloTexture()
  const haloMat = new MeshBasicMaterial({
    color: haloTexture ? '#ffffff' : '#ff9c38',
    ...(haloTexture ? { map: haloTexture } : {}),
    transparent: true,
    opacity: haloTexture ? 0.56 : 0.16,
    depthWrite: false,
    side: DoubleSide,
  })
  if (haloTexture)
    haloMat.addEventListener('dispose', () => haloTexture.dispose())
  const haloPlane = new Mesh(new PlaneGeometry(1.5, 0.55), haloMat)
  haloPlane.position.set(0, 0.23, -0.02)
  haloPlane.castShadow = haloPlane.receiveShadow = false
  haloPlane.renderOrder = 1
  haloPlane.userData.keepColor = true
  tubes.add(haloPlane)

  let lastText = '1.048596'
  let lastSurgeBucket = 0

  return (t: number, game: Journey, reveal: number, reduced: boolean) => {
    const vis = smooth((reveal - 0.15) / 0.85)
    meterRoot.visible = vis > 0.001
    if (!meterRoot.visible)
      return

    const pulse = game.pulse('divergenceMeter', 0.95)
    const target = game.divergenceValue
    let displayed: string = target

    if (pulse > 0 && !reduced) {
      const progress = 1 - pulse
      const tick = Math.floor(t * 24)
      let next = ''
      for (let i = 0; i < tubeCount; i++) {
        if (progress < 0.22 + i * 0.085)
          next += i === 1 ? (tick % 2 ? '.' : ' ') : String((tick * 7 + i * 3) % 10)
        else
          next += target[i] ?? ' '
      }
      displayed = next
    }

    const surge = reduced ? 0 : pulse
    const surgeBucket = Math.round(surge * 8)
    if (canvasCtx && digitTexture && (displayed !== lastText || surgeBucket !== lastSurgeBucket)) {
      drawDigits(canvasCtx, displayed, surgeBucket / 8)
      digitTexture.needsUpdate = true
      lastText = displayed
      lastSurgeBucket = surgeBucket
    }

    const breathe = reduced ? 0 : Math.sin(t * 2.1) * 0.04
    const proximity = smooth(1 - Math.hypot(game.x - divergenceMeterSpot.x, game.z - divergenceMeterSpot.z) / 8)
    coreMat.opacity = Math.min(0.85, 0.22 + breathe + proximity * 0.12 + surge * 0.34)
    haloMat.opacity = haloTexture
      ? Math.min(0.92, 0.5 + breathe * 1.4 + proximity * 0.14 + surge * 0.32)
      : Math.min(0.45, 0.14 + breathe * 0.5 + surge * 0.16)
  }
}
