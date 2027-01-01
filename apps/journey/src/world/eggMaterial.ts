import type { BufferGeometry, MeshPhongMaterialParameters, MeshStandardMaterialParameters, Object3D } from 'three'
import type { Models } from './models'
import { Color, Float32BufferAttribute, MeshBasicMaterial, MeshPhongMaterial, MeshStandardMaterial, SphereGeometry } from 'three'

export const eggInk = '#283953'
export const eggCream = '#fff1d6'
export const eggWood = '#bc8057'
export const eggTurn = Math.PI * 2
export const eggBead = new SphereGeometry(1, 10, 6)

// Apply after batching: Models.batch creates a fresh shadow caster.
export function trim<T extends Object3D>(part: T, keepColor = false) {
  part.traverse((child) => {
    child.castShadow = false
    if (keepColor)
      child.userData.keepColor = true
  })
  return part
}

export function glass(color: string, opacity: number) {
  return new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
}

export function shinyMaterial(params: MeshStandardMaterialParameters, mobile: boolean): MeshStandardMaterial | MeshPhongMaterial {
  if (!mobile)
    return new MeshStandardMaterial(params)
  const roughness = params.roughness ?? 0.5
  const metalness = params.metalness ?? 0
  const phong: MeshPhongMaterialParameters = {
    shininess: Math.round((1 - roughness) * 90 + 15),
    specular: metalness > 0.25 ? '#fff3d6' : '#333b48',
  }
  if (params.color !== undefined)
    phong.color = params.color
  if (params.vertexColors !== undefined)
    phong.vertexColors = params.vertexColors
  if (params.emissive !== undefined)
    phong.emissive = params.emissive
  if (params.emissiveIntensity !== undefined)
    phong.emissiveIntensity = params.emissiveIntensity
  if (params.transparent !== undefined)
    phong.transparent = params.transparent
  if (params.opacity !== undefined)
    phong.opacity = params.opacity
  if (params.depthWrite !== undefined)
    phong.depthWrite = params.depthWrite
  if (params.side !== undefined)
    phong.side = params.side
  return new MeshPhongMaterial(phong)
}

export function frostedGlass(m: Models, color: string, opacity: number, vertexColors = false) {
  return shinyMaterial({
    color,
    vertexColors,
    transparent: true,
    opacity,
    depthWrite: false,
    roughness: 0.18,
    metalness: 0.08,
    emissive: color,
    emissiveIntensity: 0.24,
  }, m.mobile)
}

export function colorGeometryGradient(geo: BufferGeometry, colorAt: (x: number, y: number, out: Color) => void, alphaAt?: (x: number, y: number, z: number) => number) {
  const pos = geo.attributes.position
  const stride = alphaAt ? 4 : 3
  const colors = new Float32Array(pos.count * stride)
  const tmp = new Color()
  for (let i = 0; i < pos.count; i++) {
    colorAt(pos.getX(i), pos.getY(i), tmp)
    tmp.toArray(colors, i * stride)
    if (alphaAt)
      colors[i * stride + 3] = alphaAt(pos.getX(i), pos.getY(i), pos.getZ(i))
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, stride))
}
