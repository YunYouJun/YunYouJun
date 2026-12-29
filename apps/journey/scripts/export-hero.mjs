import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { AnimationClip, Group, NumberKeyframeTrack, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { headHeight } from '../src/world/hero/portrait.ts'
import { Models } from '../src/world/models.ts'
import { buildTraveller } from '../src/world/traveller.ts'

// GLTFExporter's binary path uses this one browser API to read two blobs.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const { root, pose } = buildTraveller(new Models(), new Group())
const tracks = []
function record(node, key, type) {
  const value = node[key]
  tracks.push({ node, key, type, initial: Array.isArray(value) ? [...value] : value.toArray() })
}
const neutral = { time: 0, stride: 0, run: 0, flight: 0, tilt: 0, turn: 0.48, look: 0 }
pose(neutral)
root.traverse((node) => {
  if (node.isMesh) {
    if (node.morphTargetInfluences) {
      record(node, 'morphTargetInfluences', NumberKeyframeTrack)
    }
    else {
      node.geometry = mergeVertices(node.geometry, 1e-6)
    }
  }
  if (node.isGroup && node.name) {
    record(node, 'position', VectorKeyframeTrack)
    record(node, 'quaternion', QuaternionKeyframeTrack)
    record(node, 'scale', VectorKeyframeTrack)
  }
})

function sample(name, duration, run, jump) {
  const times = Array.from({ length: duration * 30 + 1 }, (_, i) => i / 30)
  const samples = tracks.map(() => [])
  for (const t of times) {
    const air = jump ? Math.max(0, 1 - ((t - 0.6) / 0.42) ** 2) : 0
    root.position.y = air * 0.61
    pose({ ...neutral, time: t, stride: t * Math.PI / 0.3, run, flight: Math.min(1, air * 1.8) })
    if (jump) {
      const head = root.getObjectByName('Head')
      head.rotation.y *= air
      head.rotation.x *= air
      head.position.y = headHeight + (head.position.y - headHeight) * air
    }
    tracks.forEach(({ node, key }, i) => {
      const value = node[key]
      samples[i].push(...(Array.isArray(value) ? value : value.toArray()))
    })
  }
  const channels = tracks.flatMap(({ node, key, type: Track, initial }, i) => {
    const values = samples[i]
    const width = values.length / times.length
    if (values.every((v, j) => Math.abs(v - initial[j % width]) < 1e-7))
      return []
    return [new Track(`${node.name}.${key}`, times, values)]
  })
  return new AnimationClip(name, duration, channels)
}

const animations = [sample('Idle', 4.8, 0, false), sample('Run', 4.8, 1, false), sample('Jump', 1.2, 0, true)]
pose(neutral)
const glb = await new GLTFExporter().parseAsync(root, { binary: true, animations })
const path = resolve(process.argv[2] || 'dist/yunyoujun.glb')
await mkdir(dirname(path), { recursive: true })
await writeFile(path, new Uint8Array(glb))
console.log(path, glb.byteLength, 'bytes')
