<script setup lang="ts">
import type { Journey } from '../game/journey'
import type { Art } from '../world/textures'
import type { Xiaoyun } from '../world/xiaoyun'
import { useLoop, useTres } from '@tresjs/core'
import { DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry } from 'three'
import { onBeforeUnmount } from 'vue'
import { backdrop, disposeWorld } from '../world/art'
import { FollowCamera } from '../world/camera'
import { makeFlight } from '../world/flight'
import { makeMeadow } from '../world/meadow'
import { group, Models } from '../world/models'
import { makePlayer } from '../world/player'
import { makeTrail } from '../world/trail'

const props = defineProps<{
  game: Journey
  xiaoyun?: Xiaoyun
  art: Art
  paused: boolean
  watching: boolean
  reduced: boolean
}>()
const emit = defineEmits<{ step: [seconds: number], ready: [] }>()
const { scene, invalidate } = useTres()
const { onBeforeRender } = useLoop()
const { game, art } = props
const root = new Group()
const rig = new FollowCamera()
const models = new Models()
const sky = backdrop(root, art)
const trail = group(root)
const meadow = group(root)
const walk = makePlayer(models, root)
const travel = makeTrail(models, trail, art)
const explore = makeMeadow(models, meadow, art)
const fly = makeFlight(models, root)
const sun = new DirectionalLight('#ffefd2', 2.12)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -10, right: 10, bottom: -10, top: 10, near: 0.3, far: 47 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias = -0.00024
sun.shadow.normalBias = 0.021
root.add(sun, sun.target, new HemisphereLight('#f2fbff', '#efe1db', 1.89))
scene.value.fog = new Fog('#cbe7f6', 38, 104)
const shade = new Mesh(new PlaneGeometry(1.48, 0.91), new MeshBasicMaterial({
  map: art.soft,
  color: '#241920',
  depthWrite: false,
  transparent: true,
}))
shade.rotation.x = -Math.PI / 2
root.add(shade)

let ready = false
onBeforeRender(({ camera, sizes, delta }) => {
  const cam = camera.value
  const aspect = sizes.aspectRatio.value
  if (!(cam instanceof PerspectiveCamera) || !Number.isFinite(aspect) || aspect <= 0)
    return
  const dt = ready && !props.paused ? Math.min(0.15, delta) : 0
  if (dt)
    emit('step', dt)
  const t = props.reduced ? 0 : game.time
  rig.update(cam, game, aspect, dt, props.reduced, props.watching)
  sky(game, rig, aspect)
  walk(game, dt, props.reduced, props.xiaoyun)
  meadow.visible = game.x > 30
  trail.visible = game.x < 87
  if (trail.visible)
    travel(game, t, dt)
  if (meadow.visible)
    explore(t, game, cam.position)
  fly(game, t, dt, rig)
  sun.target.position.set(game.x, 0, game.z)
  sun.position.set(game.x + 6, 12, game.z + 5)
  const floor = game.floor
  shade.visible = Number.isFinite(floor)
  if (shade.visible) {
    shade.position.set(game.x, floor + 0.038, game.z)
    shade.material.opacity = 0.63 / Math.max(1, game.y - floor + 1)
  }
  if (!ready) {
    ready = true
    emit('ready')
  }
  if (!props.paused)
    invalidate()
})

onBeforeUnmount(() => {
  sun.shadow.dispose()
  disposeWorld(root, art)
})
</script>

<template>
  <primitive :object="root" :dispose="null" />
</template>
