import type { BufferGeometry, Material, Object3D } from 'three'
import type { QualityProfile } from './quality'
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { desktopQuality } from './quality'

type Paint = string | Material
type V3 = [number, number, number]

export function group(parent: Object3D, x = 0, y = 0, z = 0) {
  const part = new Group()
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

// All rigid parts with solid colours can share a single material and draw.
// Batch each joint separately so limbs remain free to rotate about their pivots.
export class Models {
  readonly mobile: boolean
  private cube = new BoxGeometry()
  private orb: SphereGeometry
  private rock = new DodecahedronGeometry(1)
  private rod: CylinderGeometry
  private paints = new Map<string, MeshLambertMaterial>()
  private coloured = new MeshLambertMaterial({ vertexColors: true })

  constructor(readonly quality: QualityProfile = desktopQuality) {
    this.mobile = quality.mobile
    this.orb = new SphereGeometry(1, quality.sphereSegments[0], quality.sphereSegments[1])
    this.rod = new CylinderGeometry(1, 1, 1, quality.cylinderSegments)
  }

  paint(colour: string) {
    if (!this.paints.has(colour))
      this.paints.set(colour, new MeshLambertMaterial({ color: colour }))
    return this.paints.get(colour)!
  }

  mesh(parent: Object3D, geometry: BufferGeometry, paint: Paint, position: V3, scale: V3 = [1, 1, 1]) {
    const mesh = new Mesh(geometry, typeof paint === 'string' ? this.paint(paint) : paint)
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  box(parent: Object3D, paint: Paint, position: V3, size: V3, round = 0) {
    if (!round)
      return this.mesh(parent, this.cube, paint, position, size)
    const mesh = this.mesh(parent, new RoundedBoxGeometry(...size, this.quality.roundedSegments, round), paint, position)
    mesh.userData.ownedGeo = true
    return mesh
  }

  ball(parent: Object3D, paint: Paint, position: V3, radii: V3, faceted = false) {
    return this.mesh(parent, faceted ? this.rock : this.orb, paint, position, radii)
  }

  beam(parent: Object3D, paint: Paint, start: V3, end: V3, radius: number) {
    const dir = new Vector3(...end).sub(new Vector3(...start))
    const mid = new Vector3(...start).addScaledVector(dir, 0.5)
    const mesh = this.mesh(parent, this.rod, paint, mid.toArray(), [radius, dir.length(), radius])
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize())
    return mesh
  }

  batch(parent: Group) {
    const parts: BufferGeometry[] = []
    const colour = new Color()
    for (const child of [...parent.children]) {
      if (!(child instanceof Mesh) || !child.material.color || child.material.map || child.material.vertexColors)
        continue
      child.updateMatrix()
      const geo = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone()
      geo.applyMatrix4(child.matrix)
      if (!geo.hasAttribute('color')) {
        const tint = new Float32Array(geo.attributes.position.count * 3)
        colour.copy(child.material.color)
        for (let i = 0; i < tint.length; i += 3)
          colour.toArray(tint, i)
        geo.setAttribute('color', new Float32BufferAttribute(tint, 3))
      }
      geo.deleteAttribute('uv')
      parts.push(geo)
      child.removeFromParent()
      if (child.userData.ownedGeo)
        child.geometry.dispose()
    }
    if (!parts.length)
      return
    const geometry = mergeGeometries(parts)!
    const mesh = this.mesh(parent, geometry, this.coloured, [0, 0, 0])
    for (const part of parts)
      part.dispose()
    return mesh
  }
}
