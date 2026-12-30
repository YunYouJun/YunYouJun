import type { Group, Object3D } from 'three'
import type { Models } from './models'
import type { Pose } from './traveller'
import { MathUtils } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { buildGradCap } from './hero/portrait'
import { group } from './models'

export function buildCloudAvatar(m: Models, parent: Group, cloudUrl?: string) {
  const root = group(parent)
  root.name = 'CloudAvatar'
  root.visible = false

  const body = group(root, 0, 0.88, 0)
  // Instant soft-clay placeholder shown until cloud.glb finishes loading.
  const placeholder = group(body)
  for (const [x, y, z, rx, ry, rz] of [
    [0, 0, 0, 0.56, 0.42, 0.42],
    [-0.36, -0.06, 0.04, 0.34, 0.3, 0.32],
    [0.36, -0.06, 0.04, 0.34, 0.3, 0.32],
    [0, 0.2, 0, 0.36, 0.3, 0.34],
  ] as const) {
    m.ball(placeholder, '#fbfdff', [x, y, z], [rx, ry, rz])
  }
  for (const k of [-1, 1]) {
    m.ball(placeholder, '#2b3247', [k * 0.16, 0.02, 0.38], [0.052, 0.065, 0.03])
    m.ball(placeholder, '#ff9fb2', [k * 0.28, -0.08, 0.34], [0.075, 0.042, 0.025])
  }
  m.batch(placeholder)

  const mascot = group(body)
  mascot.visible = false
  const eyes = group(mascot, 0, -0.26, 0)
  const blushes: Object3D[] = []
  if (cloudUrl) {
    new GLTFLoader().load(cloudUrl, ({ scene }) => {
      scene.traverse((part) => {
        if (part.name.startsWith('Blush_')) {
          part.visible = false
          blushes.push(part)
        }
        part.castShadow = part.name === 'Cloud'
      })
      for (const name of ['Eye_left', 'Eye_right']) {
        const eye = scene.getObjectByName(name)
        if (eye) {
          eye.position.y = -eyes.position.y
          eyes.add(eye)
        }
      }
      mascot.add(scene)
      mascot.scale.setScalar(0.34)
      mascot.visible = true
      placeholder.visible = false
    })
  }

  const gradCap = buildGradCap(m, 0.62)
  gradCap.cap.position.set(0, 0.44, -0.01)
  gradCap.cap.rotation.set(-0.04, 0, -0.05)
  gradCap.cap.visible = false
  body.add(gradCap.cap)

  function pose({ time, run, stride, flight, tilt, look, ride = 0, steer = 0, gradCap: wearing = false, swim = 0, climb = 0, climbPhase = 0 }: Pose) {
    const hop = Math.abs(Math.sin(stride))
    const bob = 0.05 * Math.sin(time * 3.1)
    const runLift = run * hop * 0.22
    const climbLift = climb * 0.08 * Math.sin(climbPhase)
    const rideLift = ride * 0.28
    const swimDip = swim * -0.22
    body.position.y = 0.88 + bob + runLift + rideLift + swimDip + climbLift

    const squashY = 1 + run * (0.14 * hop - 0.07) + flight * 0.14 - swim * 0.08 + climb * 0.05 * Math.sin(climbPhase)
    const squashXZ = 1 / Math.sqrt(Math.max(0.72, squashY))
    body.scale.set(squashXZ, squashY, squashXZ)
    body.rotation.set(
      MathUtils.lerp(MathUtils.lerp(run * 0.14 + flight * 0.16, 0.08, ride), 0.16, swim),
      look * 0.5 + steer * 0.45 * ride,
      tilt * 0.35 + run * Math.sin(stride) * 0.08 + swim * Math.sin(time * 4.2) * 0.08,
    )

    gradCap.cap.visible = wearing
    if (wearing)
      gradCap.tassel.rotation.z = 0.09 * Math.sin(time * 3.3) + Math.min(0.26, run * 0.2 + flight * 0.22)

    const blink = (time % 3.5) > 3.38
    const happy = flight > 0.3 || ride > 0.5
    eyes.scale.set(happy && !blink ? 1.18 : 1, blink ? 0.08 : happy ? 0.52 : 1, 1)
    eyes.position.z = blink || happy ? 0.09 : 0
    for (const blush of blushes)
      blush.visible = run > 0.15 || flight > 0.2 || ride > 0.3 || swim > 0.2
  }

  return { root, pose }
}
