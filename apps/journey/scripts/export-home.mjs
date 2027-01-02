import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { Group, Mesh } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Models } from '../src/world/models.ts'
import { buildMyHomeModel } from '../src/world/myHomeModel.ts'
import { desktopQuality, mobileQuality } from '../src/world/quality.ts'

// GLTFExporter's binary path uses this one browser API to read two blobs.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const args = process.argv.slice(2)
let detail = 'low'
let outArg
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--detail') {
    const value = args[++i]
    if (value !== 'low' && value !== 'standard')
      throw new Error(`Invalid --detail value: ${value}. Expected "low" or "standard".`)
    detail = value
  }
  else if (!outArg) {
    outArg = args[i]
  }
  else {
    throw new Error(`Unexpected argument: ${args[i]}`)
  }
}

const quality = detail === 'low' ? mobileQuality : desktopQuality
const { root } = buildMyHomeModel(new Models(quality), new Group(), { detail, batch: true })
let triangles = 0
root.traverse((node) => {
  if (!(node instanceof Mesh))
    return
  if (!node.morphTargetInfluences)
    node.geometry = mergeVertices(node.geometry, 1e-6)
  const index = node.geometry.index
  triangles += index ? index.count / 3 : node.geometry.attributes.position.count / 3
})

const glb = await new GLTFExporter().parseAsync(root, { binary: true })
const bytes = new Uint8Array(glb)
const sha256 = createHash('sha256').update(bytes).digest('hex')
const path = resolve(outArg || `dist/my-home-${detail}.glb`)
await mkdir(dirname(path), { recursive: true })
await writeFile(path, bytes)
console.log(JSON.stringify({ path, detail, bytes: bytes.byteLength, triangles: Math.round(triangles), sha256 }))
