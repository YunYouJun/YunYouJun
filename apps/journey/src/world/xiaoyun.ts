import type { Mesh, Object3D } from 'three'
import type { Pose } from './traveller'
import { AnimationMixer, Euler, Group, MathUtils, Quaternion, SkinnedMesh } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from '../art/models/xiaoyun-q5-meshopt.glb?url'

// Q5's local axes follow each bone, including the mirrored limbs. Cache a
// change of basis from model space instead of adding angles in bone space.
function joint(model: Object3D, name: string) {
  const bone = model.getObjectByName(name)!
  const frame = bone.parent!.getWorldQuaternion(new Quaternion())
  const inverse = frame.clone().invert()
  const rest = frame.multiply(bone.quaternion)
  const tilt = new Euler()
  const delta = new Quaternion()
  return (pitch: number, roll = 0, yaw = 0) => {
    delta.setFromEuler(tilt.set(pitch, yaw, roll))
    bone.quaternion.copy(inverse).multiply(delta).multiply(rest)
  }
}

export async function loadXiaoyun() {
  const { scene: model, animations } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  const root = new Group()
  root.name = 'XiaoyunQ5'
  root.add(model)
  model.scale.setScalar(1.25)
  model.updateMatrixWorld(true)
  for (const id of ['Home', 'Original', 'Star']) {
    const clip = model.getObjectByName(`Clip_${id}`)!
    clip.visible = id === 'Original'
    clip.scale.setScalar(1)
  }
  // Small skinned submeshes (lashes, ribbons) can move beyond their rest
  // bounds. The whole avatar is always in view when selected.
  model.traverse((part) => {
    if (part instanceof SkinnedMesh)
      part.frustumCulled = false
  })
  const face = model.getObjectByName('Expression') as Mesh
  const head = joint(model, 'head')
  const spine = joint(model, 'spine')
  const bang = joint(model, 'ahoge')
  const hair = joint(model, 'hairBack')
  const sides = ['left', 'right'].map((side, i) => ({
    k: i === 0 ? 1 : -1,
    arm: joint(model, `${side}UpperArm`),
    elbow: joint(model, `${side}LowerArm`),
    thigh: joint(model, `${side}UpperLeg`),
    shin: joint(model, `${side}LowerLeg`),
    foot: joint(model, `${side}Foot`),
    skirt: joint(model, `${side}Hem`),
    lock: joint(model, `${side}Lock`),
    fan: joint(model, `${side}Fan`),
    ribbon: joint(model, `${side}Ribbon`),
  }))

  // The package's greeting and backflip are not locomotion cycles. Drive
  // this instance's rig from exactly the same ground contact as the traveller.
  function pose({ time, run, stride, flight, tilt, look }: Pose) {
    const swing = Math.sin(stride)
    const wind = Math.max(run, flight)
    const sway = 0.046 * Math.sin(time * 3.7) + 0.091 * wind * swing
    const lean = run * 0.111 + 0.062 * flight
    model.position.y = run * 0.046 * swing ** 2
    const blink = MathUtils.smoothstep(0.117 - Math.abs(time % 4.27 - 2.7), 0, 0.11)
    for (const eye of ['blinkLeft', 'blinkRight'])
      face.morphTargetInfluences![face.morphTargetDictionary![eye]] = blink
    spine(lean + Math.sin(time * 2.67) * 0.018)
    head(-lean * 0.8 - tilt, sway * 0.31, look)
    bang(sway - 0.22 * wind)
    hair(0.38 * wind + sway)
    for (const { k, thigh, shin, foot, arm, elbow, skirt, fan, lock, ribbon } of sides) {
      const step = k * run * swing
      const lift = -step * 0.64 + (k > 0 ? -0.9 : 0.31) * flight
      const bend = Math.max(0, k * Math.cos(stride)) * 0.85 * run + 0.54 * flight
      thigh(lift)
      shin(bend)
      foot(-lift - bend + 0.6 * Math.max(0, -step) + 0.21 * flight)
      skirt(lift * 0.44 + 0.064 * wind)
      arm(0.68 * step - flight * 0.39, k * (-0.27 + flight * 0.97 + run * 0.18))
      elbow(-0.28 - 0.69 * run)
      fan(0.41 * wind + sway, k * 0.075 * wind)
      lock(-0.24 * wind + sway * 0.5, k * (0.091 * wind + 0.025))
      ribbon(-0.32 * wind + sway)
    }
  }
  const mixer = new AnimationMixer(model)
  const hello = mixer.clipAction(animations.find(clip => clip.name === 'Hello')!)
  function greet(dt?: number) {
    if (dt === undefined) {
      if (hello.isRunning())
        hello.stop()
      return
    }
    if (!hello.isRunning())
      hello.reset().play()
    mixer.update(dt)
  }
  return { root, pose, greet }
}

export type Xiaoyun = Awaited<ReturnType<typeof loadXiaoyun>>
