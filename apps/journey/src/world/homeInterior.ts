import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { AdditiveBlending, CanvasTexture, MeshBasicMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace } from 'three'
import { freezeStaticSubtree } from './matrixUpdate'
import { group } from './models'
import { buildMyHomeModel } from './myHomeModel'
import { MY_HOME_SPEC } from './myHomePlan'
import { halo } from './parts'
import { featherLightShell } from './softLight'
import { buildWatermelonPlatter } from './watermelon'
import { buildYunTodoStand } from './yuntodoModel'

const linen = MY_HOME_SPEC.palette.linen

function signature() {
  const material = new MeshBasicMaterial({ color: linen })
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 384
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = linen
      ctx.fillRect(0, 0, 1024, 384)
      ctx.fillStyle = '#303945'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '54px STKaiti, KaiTi, "Songti SC", serif'
      ctx.fillText('希望能创作出可以成为他人回忆的事物。', 512, 192, 938)
      for (const [x, y] of [[82, 64], [938, 310]]) {
        ctx.fillStyle = '#cf6642'
        ctx.fillRect(x - 25, y - 25, 50, 50)
        ctx.fillStyle = linen
        ctx.beginPath()
        ctx.moveTo(x - 19, y)
        ctx.lineTo(x + 17, y - 14)
        ctx.lineTo(x + 5, y + 17)
        ctx.lineTo(x - 2, y + 6)
        ctx.lineTo(x + 11, y - 9)
        ctx.lineTo(x - 6, y + 3)
        ctx.fill()
      }
      material.color.set('#ffffff')
      material.map = new CanvasTexture(canvas)
      material.map.colorSpace = SRGBColorSpace
      material.map.anisotropy = 4
    }
  }
  return material
}

export function makeHomeInterior(m: Models, parent: Group): (t: number, game: Journey) => void {
  const model = buildMyHomeModel(m, parent)

  m.mesh(model.mounts.signatureWall, new PlaneGeometry(1.74, 0.62), signature(), [0, 0, 0]).userData.keepColor = true
  const aura = halo(m, model.mounts.signatureWall, 0, 0, 1.55, '#ffbf55')
  aura.position.z = -0.067
  aura.scale.y = 0.47
  aura.userData.keepColor = true

  const platter = group(model.mounts.coffeeTable)
  platter.userData.dynamic = true
  platter.scale.setScalar(0.82)
  buildWatermelonPlatter(m, platter)
  m.batch(platter)

  const deskTodo = group(model.mounts.deskAccessory)
  deskTodo.userData.dynamicSubtree = true
  deskTodo.scale.setScalar(0.28)
  const animateDeskTodo = buildYunTodoStand(m, deskTodo)
  m.batch(deskTodo)

  const { pendantLamp, bedsideLamp } = MY_HOME_SPEC.anchors
  const lamps = [pendantLamp, bedsideLamp].map(({ x, y, z, radius }) => {
    const lampGlowMat = featherLightShell(new MeshBasicMaterial({
      color: '#ffbf55',
      transparent: true,
      opacity: 0.12,
      blending: AdditiveBlending,
      depthWrite: false,
    }), 2.4)
    const lampGlow = m.mesh(parent, new SphereGeometry(radius * 2.15, 20, 14), lampGlowMat, [x, y, z])
    lampGlow.castShadow = lampGlow.receiveShadow = false
    lampGlow.renderOrder = 2
    lampGlow.userData.keepColor = true
    return lampGlow
  })

  freezeStaticSubtree(parent)
  const { screenMaterial, shadeMaterial, plantLeaves } = model.parts
  return (t, game) => {
    const night = game.nightMode ? 1 : 0
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.8)
    const pulse = game.pulse('homeSignature', 1.2)
    aura.material.opacity = 0.18 + night * 0.22 + pulse * (0.48 + 0.1 * Math.sin(t * 8))
    shadeMaterial.emissiveIntensity = 0.12 + night * (0.65 + 0.2 * breathe)
    screenMaterial.emissiveIntensity = 0.14 + night * (0.36 + 0.1 * breathe)
    for (const lamp of lamps)
      lamp.material.opacity = 0.12 + night * (0.42 + 0.14 * breathe)
    plantLeaves.rotation.z = Math.sin(t * 1.45) * 0.048
    plantLeaves.rotation.x = Math.cos(t * 1.08) * 0.025
    const watermelonPulse = game.pulse('homeWatermelon', 1)
    const bounce = watermelonPulse * Math.sin(Math.PI * (1 - watermelonPulse))
    platter.position.y = 0.16 * bounce
    platter.scale.setScalar(0.82 + 0.09 * bounce)
    animateDeskTodo(0, t)
  }
}
