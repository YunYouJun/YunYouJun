import type { BufferGeometry, Group, InstancedMesh, Material, SkinnedMesh } from 'three'
import { Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

interface MergeBucket {
  material: Material
  renderOrder: number
  castShadow: boolean
  receiveShadow: boolean
  preserveMaterial: boolean
  keepColor: boolean
  meshes: Mesh[]
}

export interface MergeOptions {
  filter?: (mesh: Mesh) => boolean
}

/**
 * Merge direct static Mesh children of `parent` that share the exact same
 * material instance and rendering flags, preserving UVs, vertex colors,
 * normals, and custom attributes without mutating or replacing the material.
 *
 * Returns the number of draw calls eliminated.
 */
export function mergeStaticMeshesByMaterial(parent: Group, options: MergeOptions = {}): number {
  const buckets = new Map<string, MergeBucket>()
  const matIds = new Map<Material, number>()
  let nextMatId = 1

  for (const child of parent.children) {
    if (!(child instanceof Mesh))
      continue
    if ((child as InstancedMesh).isInstancedMesh || (child as SkinnedMesh).isSkinnedMesh)
      continue
    if (Array.isArray(child.material))
      continue
    if (options.filter && !options.filter(child))
      continue

    const mat = child.material
    let matId = matIds.get(mat)
    if (matId === undefined) {
      matId = nextMatId++
      matIds.set(mat, matId)
    }
    const preserveMaterial = Boolean(child.userData.preserveMaterial)
    const keepColor = Boolean(child.userData.keepColor)
    const key = `${matId}|${child.renderOrder}|${Number(child.castShadow)}|${Number(child.receiveShadow)}|${Number(preserveMaterial)}|${Number(keepColor)}`
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = {
        material: mat,
        renderOrder: child.renderOrder,
        castShadow: child.castShadow,
        receiveShadow: child.receiveShadow,
        preserveMaterial,
        keepColor,
        meshes: [],
      }
      buckets.set(key, bucket)
    }
    bucket.meshes.push(child)
  }

  let saved = 0
  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2)
      continue

    const allHaveNormal = bucket.meshes.every(mesh => mesh.geometry.hasAttribute('normal'))
    const allHaveUv = bucket.meshes.every(mesh => mesh.geometry.hasAttribute('uv'))
    const allHaveColor = bucket.meshes.every(mesh => mesh.geometry.hasAttribute('color'))
    const colorItemSize = allHaveColor
      ? bucket.meshes[0].geometry.attributes.color.itemSize
      : 0
    const sameColorSize = allHaveColor
      && bucket.meshes.every(mesh => mesh.geometry.attributes.color.itemSize === colorItemSize)

    // Collect any extra custom attributes present on every mesh in the bucket.
    const commonAttrs = new Set<string>(Object.keys(bucket.meshes[0].geometry.attributes))
    for (let i = 1; i < bucket.meshes.length; i++) {
      const attrs = bucket.meshes[i].geometry.attributes
      for (const name of commonAttrs) {
        if (!attrs[name] || attrs[name].itemSize !== bucket.meshes[0].geometry.attributes[name].itemSize)
          commonAttrs.delete(name)
      }
    }
    commonAttrs.delete('position')
    if (!allHaveNormal)
      commonAttrs.delete('normal')
    if (!allHaveUv)
      commonAttrs.delete('uv')
    if (!sameColorSize)
      commonAttrs.delete('color')

    const clones: BufferGeometry[] = []
    for (const mesh of bucket.meshes) {
      mesh.updateMatrix()
      const raw = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      raw.applyMatrix4(mesh.matrix)
      for (const name of Object.keys(raw.attributes)) {
        if (name !== 'position' && !commonAttrs.has(name))
          raw.deleteAttribute(name)
      }
      clones.push(raw)
    }

    const merged = mergeGeometries(clones)
    for (const clone of clones)
      clone.dispose()
    if (!merged)
      continue

    for (const mesh of bucket.meshes) {
      mesh.removeFromParent()
      if (mesh.userData.ownedGeo)
        mesh.geometry.dispose()
    }

    const combined = new Mesh(merged, bucket.material)
    combined.renderOrder = bucket.renderOrder
    combined.castShadow = bucket.castShadow
    combined.receiveShadow = bucket.receiveShadow
    if (bucket.preserveMaterial)
      combined.userData.preserveMaterial = true
    if (bucket.keepColor)
      combined.userData.keepColor = true
    combined.userData.ownedGeo = true
    parent.add(combined)
    saved += bucket.meshes.length - 1
  }

  return saved
}
