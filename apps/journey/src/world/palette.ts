import type { Group, Object3D } from 'three'
import type { Journey } from '../game/journey'
import { DataTexture, LinearFilter, Material, MathUtils, Mesh, RGBAFormat, SpriteMaterial, Vector3 } from 'three'
import { clamp, landmarks, smooth, start, stations } from '../game/level'
import { bpm, moodFor } from '../game/music'

const size = 128
const rightMargin = 5.2
const leftMargin = 4.2

function meadowCanvas() {
  const pixels = new Uint8Array(size * size * 4)
  const texture = new DataTexture(pixels, size, size, RGBAFormat)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  let discoveries = 0
  let bloom = 0
  let complete = false
  let lastX = Infinity
  let lastZ = Infinity
  let originX = 0
  let originZ = 0

  function clear() {
    pixels.fill(0)
    texture.needsUpdate = true
    discoveries = bloom = 0
    complete = false
    lastX = lastZ = Infinity
  }

  function needsPaint(game: Journey, burst: number) {
    if (bloom === 1)
      return false
    return complete || game.found.size > discoveries
      || (burst < 0.95 && Math.hypot(game.x - lastX, game.z - lastZ) > 0.35)
  }

  function paint(game: Journey, radius: number, dt: number, reduced: boolean) {
    lastX = game.x
    lastZ = game.z
    if (game.found.size > discoveries) {
      discoveries = game.found.size
      complete = landmarks.every(item => game.found.has(item.id))
      originX = game.x
      originZ = game.z
      radius = 15
    }

    // Grow one final brush stroke from the discovery. A uniform fade would
    // put the whole valley in the bright wet edge at the same instant.
    if (complete) {
      bloom = reduced ? 1 : clamp(bloom + dt / 1.6)
      if (bloom === 1) {
        pixels.fill(255)
        texture.needsUpdate = true
        return
      }
      radius = 15 + 140 * smooth(bloom)
    }

    // Sample at texel centres. The map is rectangular, but the brush is round in metres.
    const dx = 70 / size
    const dz = 88 / size
    const x = (complete ? originX : game.x) - 44
    const z = (complete ? originZ : game.z) + 44
    let dirty = false
    for (let j = Math.max(0, Math.floor((z - radius) / dz)); j < Math.min(size, (z + radius) / dz); j++) {
      for (let i = Math.max(0, Math.floor((x - radius) / dx)); i < Math.min(size, (x + radius) / dx); i++) {
        const distance = Math.hypot((i + 0.5) * dx - x, (j + 0.5) * dz - z)
        const index = (j * size + i) * 4
        const value = Math.max(pixels[index], Math.round(255 * smooth((1 - distance / radius) * 2.4)))
        if (value > pixels[index]) {
          pixels.fill(value, index, index + 4)
          dirty = true
        }
      }
    }
    if (dirty)
      texture.needsUpdate = true
  }
  return { texture, clear, needsPaint, paint }
}

const vertex = `#include <begin_vertex>
  vec4 bloomPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    bloomPosition = instanceMatrix * bloomPosition;
  #endif
  vBloomWorld = (modelMatrix * bloomPosition).xyz;`

// Scenery, puffs and the distant sky sample the same brush in world metres.
export const paintShader = `
  uniform float uLeft, uRight, uBeat, uTime, uReveal;
  uniform float uBurst, uBurstRadius, uPlaneWake;
  uniform vec3 uPlane;

  float paintMask(vec3 p) {
    if (uBurst >= 1.0) return 1.0;
    if (uBurst <= 0.0 && uPlaneWake <= 0.0) {
      float reach = min(uRight - p.x, p.x - uLeft) + 0.38 * uBeat;
      if (reach > 2.0 && abs(p.z) < 4.0) return 1.0;
      if (reach < -2.0 || abs(p.z) > 8.0) return 0.0;
    }
    float brush = 0.29 * sin(p.y * 2.1 + p.z * 0.8 + uTime * 0.65)
                + 0.15 * cos(p.x * 1.8 - p.y * 4.7 + p.z * 2.4 - uTime * 0.41)
                + 0.065 * sin(p.y * 12.0 + p.z * 6.0 + p.x * 3.0);
    float reach = min(uRight - p.x, p.x - uLeft) + 0.38 * uBeat;
    float trail = smoothstep(-1.45, 1.45, reach + brush)
                * (1.0 - smoothstep(4.0, 8.0, abs(p.z)));
    if (uBurst <= 0.0 && uPlaneWake <= 0.0) return trail;

    vec2 offset = p.xz - vec2(44.8, 0.0);
    float d = length(offset);
    float ang = atan(offset.y, offset.x + 0.00001);
    float petals = 0.13 * sin(ang * 5.0 + d * 0.09)
                 + 0.08 * cos(ang * 9.0 - d * 0.14)
                 + 0.045 * sin(ang * 14.0 + p.y * 1.4);
    float wave = uBurstRadius - d + min(d, 26.0) * petals + brush;
    float burstMask = smoothstep(-1.8, 1.8, wave) * smoothstep(0.0, 0.12, uBurst);

    vec2 flight = uPlane.xz - vec2(44.8, 0.0);
    float along = clamp(dot(offset, flight) / max(dot(flight, flight), 0.001), 0.0, 1.0);
    float width = 2.6 - along + 0.35 * sin(12.0 * along) + brush;
    float planeMask = uPlaneWake * smoothstep(43.0, 44.8, p.x)
                    * smoothstep(-1.0, 1.0, width - length(offset - flight * along));
    return max(max(trail, planeMask), max(burstMask, smoothstep(0.92, 1.0, uBurst)));
  }

  vec3 wetPaint(vec3 ink, vec3 pigment, float mask) {
    float luma = dot(pigment, vec3(0.299, 0.587, 0.114));
    float room = 1.0 - smoothstep(0.65, 0.98, luma);
    float edge = pow(max(0.0, 4.0 * mask * (1.0 - mask)), 2.5) * room;
    float glint = uBurst * (1.0 - uBurst) * sin(uBurstRadius * 0.7 + mask * 6.283);
    return mix(ink, pigment, mask)
      + edge * glint * vec3(0.12, 0.025, -0.16)
      + edge * (0.075 + 0.14 * uBeat + 0.32 * uBurst * (1.0 - uBurst)) * vec3(1.0, 0.94, 0.80);
  }
`

const fragment = `
  if (uReveal > 0.0) {
    if (uBurst < 1.0) {
      vec3 p = vBloomWorld;
      float field = 0.0;
      if (uBurst > 0.65) {
        vec2 uv = (p.xz - vec2(44.0, -44.0)) / vec2(70.0, 88.0);
        // Don't let a previous visit's brush strokes preempt the courier on replay.
        field = texture2D(uCanvas, uv).r * smoothstep(42.0, 44.0, p.x)
              * smoothstep(0.65, 0.85, uBurst);
      }
      float colorMask = max(paintMask(p), field);
      if (colorMask < 0.999) {
        float luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        float tooth = sin(dot(vBloomWorld.xy * 18.0, vec2(12.9898, 78.233)));
        vec3 ink = vec3(0.088, 0.094, 0.105) + 0.87 * luma + 0.014 * tooth;
        gl_FragColor.rgb = colorMask <= 0.001 ? ink : wetPaint(ink, gl_FragColor.rgb, colorMask);
      }
    }
  }
`

export type PaletteUniforms = ReturnType<typeof makePalette>['uniforms']

function createSceneryPatcher(root: Group, trail: Group, meadow: Group, uniforms: PaletteUniforms) {
  const foreign = new Set<Material>()
  const patched = new Map<Material, Material>()
  const patchedMeshes = new WeakSet<Mesh>()
  const restore: (() => void)[] = []

  function collectForeign(object: Object3D, inScenery: boolean) {
    const paint = (inScenery || object === trail || object === meadow) && !object.userData.keepColor
    if (!paint && 'material' in object) {
      for (const material of [object.material].flat()) {
        if (material instanceof Material)
          foreign.add(material)
      }
    }
    for (const child of object.children)
      collectForeign(child, paint)
  }

  function patch(source: Material) {
    if (source instanceof SpriteMaterial)
      return source
    const existing = patched.get(source)
    if (existing)
      return existing

    // Material.clone() drops compile hooks. Capture the key before replacing
    // onBeforeCompile, as Three's default key is the source of that function.
    const material = foreign.has(source) ? source.clone() : source
    const compile = source.onBeforeCompile
    const cacheKey = source.customProgramCacheKey
    const key = source.customProgramCacheKey()
    material.customProgramCacheKey = () => `${key}|palette`
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer)
      const anchor = ['#include <fog_fragment>', '#include <tonemapping_fragment>', '#include <colorspace_fragment>']
        .find(chunk => shader.fragmentShader.includes(chunk))
      if (!anchor || !shader.vertexShader.includes('#include <begin_vertex>'))
        return
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = `varying vec3 vBloomWorld;\n${shader.vertexShader}`.replace('#include <begin_vertex>', vertex)
      shader.fragmentShader = `
        varying vec3 vBloomWorld;
        ${paintShader}
        uniform sampler2D uCanvas;
        ${shader.fragmentShader}`.replace(anchor, fragment + anchor)
    }
    material.needsUpdate = true
    patched.set(source, material)
    restore.push(() => {
      if (material !== source) {
        material.dispose()
        return
      }
      source.onBeforeCompile = compile
      source.customProgramCacheKey = cacheKey
      source.needsUpdate = true
    })
    return material
  }

  function patchGroup(target: Object3D) {
    collectForeign(root, false)
    const walk = (object: Object3D) => {
      if (object.userData.keepColor)
        return
      if (object instanceof Mesh && !patchedMeshes.has(object)) {
        const original = object.material
        const next = Array.isArray(original) ? original.map(patch) : patch(original)
        if (next !== original) {
          object.material = next
          restore.push(() => {
            object.material = original
          })
        }
        const extras = object.userData.extraMaterials as Material[] | undefined
        if (extras) {
          for (let i = 0; i < extras.length; i++) {
            const origExtra = extras[i]
            const patchedExtra = patch(origExtra)
            if (patchedExtra !== origExtra) {
              extras[i] = patchedExtra
              restore.push(() => {
                extras[i] = origExtra
              })
            }
          }
        }
        patchedMeshes.add(object)
      }
      for (const child of object.children)
        walk(child)
    }
    walk(target)
  }

  patchGroup(trail)
  patchGroup(meadow)

  return {
    patch: patchGroup,
    restore: () => restore.forEach(undo => undo()),
  }
}

export function makePalette(root: Group, trail: Group, meadow: Group) {
  const canvas = meadowCanvas()
  const uniforms = {
    uLeft: { value: start - leftMargin },
    uRight: { value: start + rightMargin },
    uBeat: { value: 0 },
    uTime: { value: 0 },
    uReveal: { value: 1 },
    uBurst: { value: 0 },
    uBurstRadius: { value: 0 },
    uPlane: { value: new Vector3(44.8, 2.5, 0) },
    uPlaneWake: { value: 0 },
    uCanvas: { value: canvas.texture },
  }
  const { patch, restore } = createSceneryPatcher(root, trail, meadow, uniforms)
  let beatPhase = 0
  let smoothedBeat = 0
  let atStart = true
  let leftFrontier = start - leftMargin
  let rightFrontier = start + rightMargin

  function update(game: Journey, dt: number, enabled: boolean, reduced: boolean, plane?: { position: Vector3, active: boolean }) {
    const restarting = game.furthest <= start + 0.01 && game.leftmost >= start - 0.01 && game.phase === 'trail'
    if (restarting && !atStart) {
      leftFrontier = start - leftMargin
      rightFrontier = start + rightMargin
      beatPhase = smoothedBeat = 0
      canvas.clear()
    }
    atStart = restarting

    beatPhase += dt * bpm[moodFor(game)] / 60
    const beatInBar = Math.floor(beatPhase) % 4
    const f = beatPhase % 1
    const musicBeat = smooth(f / 0.16) * Math.exp(-f * 3.0) * smooth((1 - f) / 0.14) * 1.52 * (beatInBar === 0 ? 1 : 0.66)
    const footstep = game.run * Math.abs(Math.sin(game.stride)) ** 4 * 0.45
    const rawBeat = Math.min(1.35, musicBeat * 0.72 + game.colorPulse * 0.95 + footstep)
    smoothedBeat = reduced ? 0 : MathUtils.damp(smoothedBeat, rawBeat, 9, dt)

    // A direct preview starts at its destination before the clock starts.
    const snap = game.time === 0 && dt === 0
    const left = game.seaFound ? start - 22 : game.leftmost - leftMargin
    const right = game.furthest + rightMargin
    leftFrontier = snap ? left : MathUtils.damp(leftFrontier, left, 5.5, dt)
    rightFrontier = snap ? right : MathUtils.damp(rightFrontier, right, 5.5, dt)
    uniforms.uLeft.value = leftFrontier
    uniforms.uRight.value = rightFrontier
    uniforms.uBeat.value = smoothedBeat
    uniforms.uTime.value = reduced ? 0 : game.time
    uniforms.uReveal.value = Number(enabled)

    // Follow the 5.2 s camera turn, including rewind. Leave the first few
    // metres to the plane before the splash overtakes it and fills the valley.
    const onTrail = game.phase === 'trail' && game.x <= stations.threshold + 0.01
    const burst = onTrail ? 0 : smooth((game.turn - 0.12) / 0.78)
    uniforms.uBurst.value = burst
    uniforms.uBurstRadius.value = 2 * burst + 96 * burst ** 2
    if (plane)
      uniforms.uPlane.value.copy(plane.position)
    uniforms.uPlaneWake.value = !onTrail && plane?.active
      ? smooth(game.turn / 0.18) * (1 - smooth(game.meadowTime / 2))
      : 0

    if (game.phase !== 'trail' && canvas.needsPaint(game, burst))
      canvas.paint(game, 9 + smoothedBeat * 3.5, dt, reduced)
  }

  function dispose() {
    restore()
    canvas.texture.dispose()
  }
  return { update, uniforms, patch, dispose }
}
