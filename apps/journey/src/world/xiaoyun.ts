import type { Mesh, Object3D } from 'three'
import type { Pose } from './traveller'
import { AnimationMixer, Euler, Group, MathUtils, Quaternion, SkinnedMesh } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from '../art/models/xiaoyun-q5-meshopt.glb?url'
import { attachHairpins } from './hairpins'
import { buildGradCap } from './hero/portrait'
import { Models } from './models'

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
  const wear = attachHairpins(model)
  wear('cloud')
  const headBone = model.getObjectByName('head')!
  const gradCap = buildGradCap(new Models(), 0.56)
  // Perched neatly between Xiaoyun's twin buns so nothing clips.
  gradCap.cap.position.set(0, 0.24, -0.005)
  gradCap.cap.rotation.x = -0.08
  gradCap.cap.visible = false
  headBone.add(gradCap.cap)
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
  function pose({ time, run, stride, flight, tilt, look, ride = 0, steer = 0, gradCap: wearing = false, swim = 0, climb = 0, climbPhase = 0 }: Pose) {
    const swing = Math.sin(stride)
    const wind = Math.max(run, flight, ride * (0.28 + 0.92 * run), swim * 0.55, climb * 0.45)
    const sway = 0.046 * Math.sin(time * 3.7) + 0.091 * wind * swing
    const lean = run * 0.111 + 0.062 * flight
    gradCap.cap.visible = wearing
    if (wearing)
      gradCap.tassel.rotation.z = 0.08 * Math.sin(time * 3.1) + Math.min(0.24, run * 0.18 + flight * 0.2)
    model.position.y = MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(run * 0.046 * swing ** 2, 0.009 * Math.sin(stride * 1.4) * run, ride), -0.3, swim), 0.02 * Math.sin(climbPhase), climb)
    const blink = MathUtils.smoothstep(0.117 - Math.abs(time % 4.27 - 2.7), 0, 0.11)
    for (const eye of ['blinkLeft', 'blinkRight'])
      face.morphTargetInfluences![face.morphTargetDictionary![eye]] = blink
    const spineWalk = lean + Math.sin(time * 2.67) * 0.018
    const spineRide = 0.11 + 0.04 * run + Math.sin(time * 2.67) * 0.015
    spine(MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(spineWalk, spineRide, ride), 0.14, swim), 0.2, climb))
    head(
      MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(-lean * 0.8 - tilt, -0.09 - tilt, ride), -0.18, swim), -0.12, climb),
      MathUtils.lerp(sway * 0.31, sway * 0.28, ride),
      look + steer * 0.35 * ride,
    )
    bang(sway - 0.22 * wind)
    hair(0.38 * wind + sway)
    for (const { k, thigh, shin, foot, arm, elbow, skirt, fan, lock, ribbon } of sides) {
      const step = k * run * swing
      const kick = Math.sin(time * 6.2 + (k > 0 ? 0 : Math.PI))
      const paddle = Math.sin(time * 4.4)
      const rung = Math.sin(climbPhase + (k > 0 ? 0 : Math.PI))
      const lift = -step * 0.64 + (k > 0 ? -0.9 : 0.31) * flight
      const bend = Math.max(0, k * Math.cos(stride)) * 0.85 * run + 0.54 * flight
      thigh(MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(lift, -1.42, ride), 0.22 + kick * 0.32, swim), -0.68 - rung * 0.42, climb), k * 0.08 * ride)
      shin(MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(bend, 1.14, ride), 0.26 + Math.max(0, -kick) * 0.25, swim), 0.85 + Math.max(0, rung) * 0.45, climb))
      foot(MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(-lift - bend + 0.6 * Math.max(0, -step) + 0.21 * flight, 0.28, ride), 0.2, swim), 0.14, climb))
      skirt(MathUtils.lerp(MathUtils.lerp(lift * 0.44 + 0.064 * wind, -0.58, ride), -0.35, swim))
      arm(
        MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(0.68 * step - flight * 0.39, -0.78 - k * steer * 0.16, ride), -0.9 + paddle * 0.42, swim), -1.85 + rung * 0.52, climb),
        k * MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(-0.27 + flight * 0.97 + run * 0.18, -0.08, ride), -0.82 - 0.3 * Math.cos(time * 4.4), swim), -0.15, climb),
      )
      elbow(MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(-0.28 - 0.69 * run, -0.32, ride), -0.5 - 0.2 * paddle, swim), -0.56 - Math.max(0, -rung) * 0.38, climb))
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
  return { root, pose, greet, wear }
}

export type Xiaoyun = Awaited<ReturnType<typeof loadXiaoyun>>
