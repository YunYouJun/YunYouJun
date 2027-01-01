import type { BufferGeometry, MeshBasicMaterial } from 'three'
import { Float32BufferAttribute } from 'three'

/**
 * Bake an RGBA vertex-colour gradient onto an open light cone/beam so alpha
 * fades from `peak` at the source to 0 at the far end. `along` maps a vertex
 * position to 0 (source) … 1 (far end).
 */
export function bakeBeamFade(
  geo: BufferGeometry,
  rgb: readonly [number, number, number],
  along: (x: number, y: number, z: number) => number,
  exponent = 1.55,
  peak = 1,
) {
  const pos = geo.attributes.position
  const colors = new Float32BufferAttribute(pos.count * 4, 4)
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, along(pos.getX(i), pos.getY(i), pos.getZ(i))))
    colors.setXYZW(i, rgb[0], rgb[1], rgb[2], (1 - t) ** exponent * peak)
  }
  geo.setAttribute('color', colors)
  return geo
}

/**
 * Feather a volumetric light shell: alpha *= |N·V|^exponent so silhouettes
 * vanish and only the soft core of the cone reads. Keeps every standard chunk
 * (fog, tonemapping, colourspace) intact.
 */
export function featherLightShell(mat: MeshBasicMaterial, exponent = 1.5) {
  const power = exponent.toFixed(2)
  mat.customProgramCacheKey = () => `soft-light-shell|${power}`
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vSoftNormal;\nvarying vec3 vSoftView;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', `#include <project_vertex>
  vSoftNormal = normalize(normalMatrix * normal);
  vSoftView = -mvPosition.xyz;`)
    shader.fragmentShader = `varying vec3 vSoftNormal;\nvarying vec3 vSoftView;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
  float softFacing = abs(dot(normalize(vSoftNormal), normalize(vSoftView)));
  diffuseColor.a *= pow(softFacing, ${power});`)
  }
  return mat
}

/**
 * Turn a flat quad into a soft warm elliptical light pool: radial gaussian
 * falloff from the centre to exactly 0 at the quad edge (the quad's aspect
 * ratio sets the ellipse).
 */
export function radialLightPool(mat: MeshBasicMaterial) {
  mat.customProgramCacheKey = () => 'soft-light-pool'
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec2 vPoolUv;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vPoolUv = uv;`)
    shader.fragmentShader = `varying vec2 vPoolUv;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 poolP = (vPoolUv - 0.5) * 2.0;
  float poolR2 = dot(poolP, poolP);
  float pool = exp(-poolR2 * 2.6) * (1.0 - smoothstep(0.45, 1.0, poolR2));
  diffuseColor.rgb *= mix(vec3(0.92, 0.78, 0.58), vec3(1.06, 1.0, 0.9), exp(-poolR2 * 5.0));
  diffuseColor.a *= pool;`)
  }
  return mat
}
