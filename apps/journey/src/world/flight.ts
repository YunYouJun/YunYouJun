import type { Group, PerspectiveCamera } from 'three'
import type { Journey } from '../game/journey'
import type { FollowCamera } from './camera'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import { BufferGeometry, Color, DodecahedronGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, MathUtils, MeshBasicMaterial, Object3D, OctahedronGeometry, Vector3 } from 'three'
import cloudUrl from '../art/models/cloud.glb?url'
import { clamp, fieldStart, propsX, smooth, start, stations } from '../game/level'
import { loadCloudScene } from './cloudModel'
import { group, randomSource } from './models'
import { halo } from './parts'
import { desktopQuality } from './quality'

export { cloudUrl }

function paperPlane(m: Models, root: Group, gold = false) {
  const plane = group(root)
  const geo = new BufferGeometry()
  const sides = [
    [-0.55, 0.23, -0.56],
    [-0.28, 0.055, -0.045],
    [-0.43, -0.21, 0],
    [-0.28, 0.055, 0.045],
    [-0.55, 0.23, 0.56],
  ]
  const points: number[] = []
  const colors: number[] = []
  for (let i = 0; i < 4; i++) {
    points.push(0.76, 0.07, 0, ...sides[i], ...sides[i + 1])
    const tint = [[1, 1, 1], [0.034, 0.15, 0.44], [0.09, 0.36, 0.72], [0.61, 0.9, 1]][i]
    colors.push(...tint, ...tint, ...tint)
    if (i === 0 || i === 3) {
      // A folded hem along the two outer edges, in the same draw call.
      const tip = sides[i === 0 ? 0 : 4]
      const hem = gold ? [1, 0.56, 0.055] : [0.025, 0.26, 0.74]
      points.push(0.76, 0.07, 0, ...tip, tip[0], tip[1] - (gold ? 0.06 : 0.018), tip[2])
      colors.push(...hem, ...hem, ...hem)
    }
  }
  geo.setAttribute('position', new Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  m.mesh(plane, geo, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }), [0, 0, 0])
  return plane
}

function paintRibbon(root: Group, plane: Group) {
  const ribbon = group(root)
  ribbon.userData.keepColor = true
  const drops = new InstancedMesh(new DodecahedronGeometry(), new MeshBasicMaterial(), 36)
  const colors = ['#ff7b6b', '#ffd454', '#66e0a3', '#5cc8ff', '#c29dff']
  const dot = new Object3D()
  const random = randomSource(2026)
  const spray = Array.from({ length: drops.count }, (_, i) => {
    drops.setColorAt(i, new Color(colors[i % colors.length]))
    return { wing: i % 2 ? 1 : -1, spread: random(), lift: random() - 0.3, phase: random() }
  })
  drops.frustumCulled = false
  ribbon.add(drops)
  const history = Array.from({ length: 96 }, () => ({ time: 0, left: new Vector3(), right: new Vector3() }))
  const left = new Vector3()
  const right = new Vector3()
  const nose = new Vector3()
  const forward = new Vector3()
  const screen = new Vector3()
  let count = 0
  let head = 0
  return (game: Journey, t: number, camera: PerspectiveCamera, narrow: number) => {
    const strength = smooth((game.turn - 0.1) / 0.23) * (1 - smooth((game.turn - 0.65) / 0.35))
    ribbon.visible = plane.visible && game.phase === 'turn' && !game.returning && t > 0
    if (!ribbon.visible) {
      count = 0
      return
    }
    // Time-stamp actual world positions so the wake follows the bank even
    // at low frame rates. Pausing must not evict previous samples.
    if (!count || t - history[head].time >= 1 / 150) {
      head = (head + 1) % history.length
      const sample = history[head]
      sample.time = t
      sample.left.set(-0.55, 0.23, -0.56).applyMatrix4(plane.matrixWorld)
      sample.right.set(-0.55, 0.23, 0.56).applyMatrix4(plane.matrixWorld)
      count = Math.min(count + 1, history.length)
    }
    ribbon.visible = count > 1 && strength > 0
    if (!ribbon.visible)
      return
    camera.updateMatrixWorld()
    nose.set(0.76, 0.07, 0).applyMatrix4(plane.matrixWorld).project(camera)
    forward.setFromMatrixPosition(plane.matrixWorld).project(camera).sub(nose).negate()
    // Both vectors in the screen-space dot product are in NDC.
    forward.x *= camera.aspect ** 2
    forward.z = 0
    forward.normalize()
    spray.forEach(({ wing, spread, lift, phase }, i) => {
      const age = (t * 1.15 + phase) % 1
      const time = t - age * 0.58
      let index = head
      let newer = history[head]
      let older = newer
      for (let j = 1; j < count; j++) {
        index = (index + history.length - 1) % history.length
        newer = older
        older = history[index]
        if (older.time <= time)
          break
      }
      const f = Math.max(0, (time - older.time) / (newer.time - older.time))
      left.lerpVectors(older.left, newer.left, f)
      right.lerpVectors(older.right, newer.right, f)
      const width = (1 + age * spread * 0.46) * (1 - 0.52 * narrow)
      dot.position.lerpVectors(left, right, 0.5 + wing * 0.5 * width)
      dot.position.y += age * (lift * 0.95 - age * 1.18)
      // A receding wing can project past the nose as the lens crosses it.
      screen.copy(dot.position).project(camera)
      const margin = smooth((0.96 - Math.max(Math.abs(screen.x), Math.abs(screen.y))) / 0.13)
      const behind = smooth((-screen.sub(nose).dot(forward) - 0.035) / 0.08)
      dot.rotation.set(phase * 6, age * 2.1, age - lift)
      const size = strength * behind * margin * (0.04 + 0.055 * spread) * Math.sin(Math.PI * age)
      dot.scale.set(size * 1.9, size, size * 0.65)
      dot.updateMatrix()
      drops.setMatrixAt(i, dot.matrix)
    })
    drops.instanceMatrix.needsUpdate = true
  }
}

function courier(m: Models, root: Group) {
  const plane = paperPlane(m, root)
  const ribbon = paintRibbon(root, plane)
  const live = { position: new Vector3(), active: false }
  const vapour = new MeshBasicMaterial({ color: '#fffbee', transparent: true, opacity: 0.88 })
  const dashes = Array.from({ length: 13 }, (_, i) => {
    const dot = m.ball(root, vapour, [0, 0, 0], [1, 1, 1], true)
    dot.castShadow = false
    dot.scale.setScalar(0.034 - i * 0.00185)
    return dot
  })
  let since = 0
  function update(game: Journey, t: number, dt: number, camera: PerspectiveCamera) {
    const up = smooth((game.turn - 0.025) / 0.97)
    const turning = game.phase === 'turn'
    const away = game.phase === 'meadow' ? Math.min(game.meadowTime, 5) : 0
    const posted = game.posted && game.x >= stations.envelope
    if (game.time === 0 && game.phase === 'trail')
      since = 0
    // A shortcut can start the turn on a zero-delta frame, before the letter flies.
    since = turning || game.phase === 'meadow' || posted ? Math.min(1, since + dt) : 0
    if (turning)
      since = Math.max(since, 1 / 60)
    const launch = smooth(since)
    const arc = t * 2.6
    const bank = Math.sin(up * Math.PI)
    const narrow = smooth((1 - camera.aspect) / 0.55)
    const x = Math.min(game.x, fieldStart) + (1.68 - 0.44 * narrow * bank) * launch + 0.1 * Math.sin(arc) + 12 * up ** 2 + away * 8
    const y = 2.55 + 0.69 * launch + 0.126 * Math.sin(arc) + 1.14 * up + 0.33 * bank + 2.3 * away
    const z = -0.12 - 1.83 * bank + 1.52 * up - away * 4.9
    const ward = game.phase === 'trail' && posted
      ? 1 - smooth((Math.abs(x - propsX.hospital) - 1.36) / 0.94)
      : 0
    plane.visible = since > 0 && away < 4.9 && ward < 1
    plane.position.set(x, y, z)
    const roll = smooth((game.turn - 0.12) / 0.23) * (1 - smooth((game.turn - 0.65) / 0.35))
    plane.rotation.set(
      0.32 + 0.34 * Math.sin(arc * 0.61) - roll * 1.04,
      0.26 - roll * 0.58 + 0.44 * up * (1 - roll),
      0.16 + 0.12 * Math.cos(arc) + roll * 0.26,
      'YZX',
    )
    const size = (1 - ward) * smooth(since * 2) * (1 - smooth((away - 2.2) / 2.6))
    plane.scale.setScalar(size * (0.73 + up * 0.83 + bank * 0.19))
    live.active = plane.visible
    plane.getWorldPosition(live.position)
    ribbon(game, t, camera, narrow)
    vapour.opacity = 0.88 * (1 - smooth((game.turn - 0.12) / 0.23))
    dashes.forEach((dot, i) => {
      dot.visible = plane.visible && size > 0.9 && vapour.opacity > 0
      const d = 0.41 + i * 0.124
      dot.position.set(x - d * (1 + up * 1.4), y - 0.08 + 0.16 * Math.sin(arc - d * 1.56) - 0.24 * d, z + d * 0.44 * up)
    })
  }
  return { update, plane: live }
}

function wishCourier(m: Models, root: Group) {
  const flight = group(root)
  flight.userData.keepColor = true
  flight.visible = false
  const plane = paperPlane(m, flight, true)
  plane.name = 'WishPlane'
  const glow = halo(m, flight, 0, 0, 1.1, '#ffe799')
  const wake = new InstancedMesh(new OctahedronGeometry(), new MeshBasicMaterial(), m.mobile ? 12 : 24)
  wake.name = 'WishWake'
  wake.userData.keepColor = true
  wake.frustumCulled = false
  flight.add(wake)
  const colors = ['#ffbf39', '#fff9ce', '#75e6ff']
  for (let i = 0; i < wake.count; i++)
    wake.setColorAt(i, new Color(colors[i % colors.length]))
  const dot = new Object3D()
  const tangent = new Vector3()
  const live = { position: new Vector3(), active: false }
  let sequence = -1
  let yaw = 0
  let width = 1

  // Sample the same launch-relative path for the nose and older wake points.
  // No frame history to flush on a second wish or advance while paused.
  function sample(out: Vector3, origin: Journey['wishOrigin'], u: number, reduced: boolean) {
    const meadow = origin.phase === 'meadow'
    const sweep = reduced ? 0 : 1.35 * Math.sin(2 * Math.PI * u)
    const right = width * ((meadow ? 0.5 : 2.6) * u + sweep)
    const forward = (meadow ? 2.8 : 1.8) * u
    return out.set(
      origin.x + right * Math.cos(yaw) + forward * Math.sin(yaw),
      origin.y + (meadow ? 4.5 : 3.7) * u + (reduced ? 0 : 0.34 * (1 - (1 - u) ** 6)),
      origin.z + right * Math.sin(yaw) - forward * Math.cos(yaw),
    )
  }

  function update(game: Journey, rig: FollowCamera, view: PerspectiveCamera, reduced: boolean) {
    const origin = game.wishOrigin
    live.active = game.wishTimer > 0 && Boolean(game.wishText)
    flight.visible = live.active
    if (!live.active) {
      sequence = -1
      live.position.copy(plane.position)
      return
    }
    if (sequence !== game.wishSeq) {
      sequence = game.wishSeq
      yaw = origin.phase === 'meadow' ? rig.yaw : 0
      width = MathUtils.clamp(view.aspect, 0.55, 1)
    }
    const u = 1 - clamp(game.wishTimer / game.wishDuration)
    const fade = smooth((1 - u) / 0.27)
    sample(plane.position, origin, u, reduced)
    live.position.copy(plane.position)
    sample(tangent, origin, u + 0.001, reduced).sub(plane.position)
    // The folded nose points along local +X. Roll last, around that axis.
    plane.rotation.set(
      reduced ? 0.24 : 0.27 + 0.58 * Math.sin(2 * Math.PI * u),
      Math.atan2(-tangent.z, tangent.x),
      Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z)),
      'YZX',
    )
    const size = (0.32 + 0.48 * smooth(u / 0.13)) * fade
    plane.scale.setScalar(size)
    glow.quaternion.copy(view.quaternion)
    glow.position.set(0, 0, -0.48 * size).applyQuaternion(view.quaternion).add(plane.position)
    glow.scale.setScalar(size)
    glow.material.opacity = 0.56 * fade

    for (let i = 0; i < wake.count; i++) {
      const age = (i / wake.count + u * (reduced ? 2 : 5)) % 1
      const at = u - age * 0.19
      sample(dot.position, origin, Math.max(0, at), reduced)
      const spread = age * (reduced ? 0.08 : 0.34)
      dot.position.x += spread * Math.cos(i * 2.4)
      dot.position.z += spread * Math.sin(i * 2.4)
      dot.position.y -= spread * age
      dot.rotation.set(i, i * 0.7, reduced ? 0 : age * 4)
      const radius = (0.035 + 0.012 * (i % 3)) * Math.sin(Math.PI * age) * smooth(at / 0.05) * fade
      dot.scale.set(radius, radius * 1.65, radius * 0.68)
      dot.updateMatrix()
      wake.setMatrixAt(i, dot.matrix)
    }
    wake.instanceMatrix.needsUpdate = true
  }
  return { update, wishPlane: live }
}

function littleCloud(m: Models, root: Group) {
  const cloud = group(root)
  const inviteGlow = halo(m, root, propsX.littleCloud, 1.48, 0.92, '#ffe588')
  inviteGlow.position.z = -0.78
  inviteGlow.userData.keepColor = true
  inviteGlow.visible = false
  // The GLB's eye vertices are in shell coordinates. Blink & emote around their centre.
  const eyes = group(cloud, 0, -0.26, 0)
  const blushes: Object3D[] = []
  void loadCloudScene(cloudUrl).then((scene) => {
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
    cloud.add(scene)
  }).catch(() => {})
  let followX = propsX.littleCloud
  let followY = 1.56
  let followZ = -0.58
  let lastX = start
  let idleTime = 0
  return (game: Journey, t: number, dt: number, camera: FollowCamera) => {
    const r = camera.reveal
    if (!game.cloudObtained) {
      const waiting = game.phase === 'trail' && Math.abs(game.x - propsX.littleCloud) < 13
      cloud.visible = waiting
      inviteGlow.visible = waiting
      if (!waiting)
        return
      const near = Math.max(0, 1 - Math.abs(game.x - propsX.littleCloud) / 4.2)
      followX = propsX.littleCloud
      followY = 1.56 + 0.12 * Math.sin(t * 2.6) + near * 0.08 * Math.abs(Math.sin(t * 6.4))
      followZ = -0.58
      cloud.position.set(followX, followY, followZ)
      cloud.scale.setScalar(0.195 * (1 + near * 0.08))
      cloud.rotation.set(0.08, Math.sin(t * 1.4) * 0.28, 0.09 * Math.sin(t * 2.4))
      inviteGlow.position.y = followY - 0.06
      inviteGlow.material.opacity = 0.34 + 0.22 * Math.sin(t * 3.1) + 0.22 * near
      const blink = (t % 3.4) > 3.28
      eyes.scale.set(near > 0.45 && !blink ? 1.2 : 1, blink ? 0.08 : near > 0.45 ? 0.5 : 1, 1)
      eyes.position.z = blink || near > 0.45 ? 0.09 : 0
      for (const blush of blushes)
        blush.visible = near > 0.25
      return
    }

    inviteGlow.visible = false
    const moving = Math.abs(game.x - lastX) > 0.004 || game.run > 0.06
    lastX = game.x
    idleTime = moving ? 0 : idleTime + dt
    cloud.visible = game.form !== 'cloud'
    if (!cloud.visible)
      return

    let recentPoke = false
    for (const at of game.pokes.values()) {
      if (game.time - at >= 0 && game.time - at < 1.8) {
        recentPoke = true
        break
      }
    }
    const happy = game.prizeTimer > 0 || recentPoke || (game.found.size > 0 && game.phase === 'meadow') || game.colorPulse > 0.55
    const excited = (!game.grounded && !game.inSea) || game.windborne || (game.riding && game.run > 0.25)
    const surprised = game.inSea
    const sleepy = game.nightMode && idleTime > 1.8

    const targetX = game.phase === 'meadow'
      ? game.x + Math.cos(camera.yaw) * 1.32
      : game.x + (game.facing >= 0 ? -1.15 : 1.15)
    const targetY = game.y + (game.riding ? 2.48 : game.inSea ? 1.72 : 2.15) + 0.14 * Math.sin(t * (sleepy ? 1.4 : 2.55)) + Math.sin(game.turn * Math.PI) * 0.48
    const targetZ = game.phase === 'meadow'
      ? game.z + Math.sin(camera.yaw) * 1.32
      : -0.38

    const damp = t === 0 ? 1 : 0.08
    followX = MathUtils.lerp(followX, targetX, damp)
    followY = MathUtils.lerp(followY, targetY, damp)
    followZ = MathUtils.lerp(followZ, targetZ, damp)
    cloud.position.set(followX, followY, followZ)

    const idleFlip = idleTime > 2.2 ? smooth(Math.sin((idleTime - 2.2) * 0.72) * 1.4 - 0.9) : 0
    const hop = happy ? 0.16 * Math.abs(Math.sin(t * 7.5)) : 0
    cloud.position.y += hop
    cloud.scale.setScalar(0.165 * (1.06 - r * 0.26) * (happy ? 1.08 : 1))
    const look = game.atEdge ? Math.sin(t * 1.77) : idleTime > 2 ? Math.sin(t * 0.9) * 0.45 : -0.4
    cloud.rotation.set(
      excited ? 0.2 : sleepy ? 0.06 : 0.1,
      -camera.yaw + look * 0.52 + idleFlip * Math.PI * 2,
      (surprised ? Math.sin(t * 24) * 0.08 : 0.085 * Math.sin(t * 2.4)),
    )

    const blink = (t % (sleepy ? 2.8 : 3.61)) > (sleepy ? 2.45 : 3.49)
    let eyeX = 1
    let eyeY = blink ? 0.08 : 1
    if (surprised) {
      eyeX = 1.22
      eyeY = 1.3
    }
    else if (happy && !blink) {
      eyeX = 1.22
      eyeY = 0.46
    }
    else if (excited && !blink) {
      eyeY = 1.16
    }
    eyes.scale.set(eyeX, eyeY, 1)
    eyes.position.z = blink || happy ? 0.09 : 0
    for (const blush of blushes)
      blush.visible = happy || surprised || (idleTime > 4 && Math.sin(t * 1.1) > 0.4)
  }
}

export function makeFlight(m: Models, root: Group, quality: QualityProfile = desktopQuality) {
  const { update: send, plane } = courier(m, root)
  const { update: sendWish, wishPlane } = wishCourier(m, root)
  const first = paperPlane(m, root)
  const float = littleCloud(m, root)
  const random = randomSource(2019)
  const petals = new InstancedMesh(new DodecahedronGeometry(), new MeshBasicMaterial(), quality.flightPetals)
  petals.frustumCulled = false
  root.add(petals)
  const transform = new Object3D()
  const origins = Array.from({ length: petals.count }, (_, i) => {
    const pink = i % 3 === 1
    petals.setColorAt(i, new Color(pink ? '#ffd8db' : '#fff9b5'))
    return { pink, dx: random() * 24, dy: random() * 5.4, dz: random() * 9 - 6.5 }
  })
  function update(game: Journey, t: number, dt: number, camera: FollowCamera, view: PerspectiveCamera, reduced = false) {
    send(game, t, dt, view)
    sendWish(game, camera, view, reduced)
    const launch = smooth((game.x - stations.launch + 0.2) / 6)
    first.visible = launch < 1
    const approach = smooth((game.x - stations.launch + 4) / 3.83)
    first.position.set(stations.launch - 1.28 + 1.87 * approach + 10.1 * launch, 2.43 + 0.082 * Math.cos(t * 3) + launch * 3.6 + Math.sin(launch * Math.PI) * 1.13, -0.36)
    first.scale.setScalar(0.85 - 0.77 * launch)
    first.rotation.set(0.57 + 0.42 * Math.sin(launch * 7), -0.12, 0.29 + 0.3 * Math.cos(4.5 * launch))
    float(game, t, dt, camera)
    for (let i = 0; i < petals.count; i++) {
      const { pink, dx, dy, dz } = origins[i]
      if (pink)
        transform.scale.set(0.046, 0.015, 0.032)
      else
        transform.scale.setScalar(0.014)
      const height = 5.4 - (dy + t * 0.34) % 5.4
      transform.position.set(game.x + 14 - (dx + t * 0.88) % 24, game.y * camera.reveal + height, game.z + dz + 0.41 * Math.sin(t + dy))
      transform.rotation.set(t * 2.6 + dx, dy * 2.42, t * 1.31 + dx)
      transform.updateMatrix()
      petals.setMatrixAt(i, transform.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  }
  return { update, plane, wishPlane }
}
