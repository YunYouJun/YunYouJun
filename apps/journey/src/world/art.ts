import type { Group, Material, Object3D, Texture } from 'three'
import type { Journey } from '../game/journey'
import type { FollowCamera } from './camera'
import {
  Color,
  DataTexture,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SkinnedMesh,
  Sprite,
  SRGBColorSpace,
  TextureLoader,
  Object3D as Transform,
  Vector2,
} from 'three'
import adv from '../art/adv.svg'
import cook from '../art/cook.svg'
import flora from '../art/flora.webp'
import grass from '../art/grass.webp'
import keepsakes from '../art/keepsakes.webp'
import stone from '../art/stone.webp'
import together from '../art/together.webp'
import trees from '../art/trees.webp'
import valaxy from '../art/valaxy.png'
import valley from '../art/valley.webp'
import { clamp, smooth } from '../game/level'

export async function loadArt() {
  const loader = new TextureLoader()
  const [sky, rock, plants, woods, items, turf, novel, blog, food, photo] = await Promise.all(
    [valley, stone, flora, trees, keepsakes, grass, adv, valaxy, cook, together].map(async (url) => {
      const texture = await loader.loadAsync(url)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 4
      return texture
    }),
  )
  sky.wrapS = sky.wrapT = MirroredRepeatWrapping
  turf.wrapS = turf.wrapT = MirroredRepeatWrapping
  turf.repeat.set(40.1, 32.4)
  rock.wrapS = rock.wrapT = RepeatWrapping
  const pixels = new Uint8Array(64 * 64 * 4)
  for (let n = 0; n < 4096; n++) {
    const d = Math.hypot(n % 64 - 31.5, Math.floor(n / 64) - 31.5) / 32
    pixels.set([255, 255, 255, 255 * (1 - smooth(d)) ** 2], n * 4)
  }
  const soft = new DataTexture(pixels, 64, 64)
  soft.needsUpdate = true
  return { sky, rock, plants, woods, items, soft, turf, novel, blog, food, photo }
}

export type Art = Awaited<ReturnType<typeof loadArt>>

export function disposeWorld(root: Group, art: Art) {
  const materials = new Set<Material>()
  root.traverse((object) => {
    if (object instanceof Sprite)
      materials.add(object.material)
    if (object instanceof Mesh) {
      object.geometry.dispose()
      if (object instanceof InstancedMesh)
        object.dispose()
      if (object instanceof SkinnedMesh)
        object.skeleton.dispose()
      for (const material of [object.material].flat())
        materials.add(material)
    }
  })
  materials.forEach(m => m.dispose())
  Object.values(art).forEach(t => t.dispose())
}

function tile(index: number, count: number, bottom = 0, top = 1) {
  const geometry = new PlaneGeometry()
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (index + 0.004 + 0.992 * uv.getX(i)) / count, bottom + uv.getY(i) * (top - bottom))
  return geometry
}

export function pickup(art: Art, parent: Object3D, index: number, size: number) {
  const obj = new Mesh(tile(index, 3), new MeshBasicMaterial({
    map: art.items,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  }))
  obj.scale.setScalar(size)
  obj.renderOrder = 3
  parent.add(obj)
  return obj
}

export function backdrop(parent: Group, art: Art) {
  // Only the distant sky and valley are painted. Rotate the panorama behind
  // the geometry, keeping the skyline in step with the actual camera pitch.
  const offset = new Vector2()
  const size = new Vector2()
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { sky: { value: art.sky }, scaleUV: { value: size }, origin: { value: offset } },
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 tex;
      uniform vec2 scaleUV, origin;
      void main(){
        tex = (uv - .5) * scaleUV + origin;
        gl_Position = vec4(position.xy, .999, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 tex;
      uniform sampler2D sky;
      void main(){
        vec2 pano = tex;
        // Break the symmetry of repeating cloud banks on a full orbit.
        float secondHalf = smoothstep(.96, 1.35, mod(tex.x, 2.));
        pano.y += .045 * secondHalf * sin(tex.x * 9.425) * smoothstep(.44, .8, tex.y);
        vec3 pigment = texture2D(sky, pano).rgb;
        gl_FragColor = vec4(mix(pigment, vec3(.38,.61,.92), .074), 1.);
        #include <colorspace_fragment>
      }
    `,
  }))
  sky.frustumCulled = false
  sky.renderOrder = -1000
  parent.add(sky)
  return (game: Journey, camera: FollowCamera, aspect: number) => {
    const width = clamp(0.53 * aspect, 0.385, 1.22)
    size.set(width, 1.062)
    offset.set(
      0.437 + Math.min(game.x, 45) * 0.0012 + camera.yaw * 2 / Math.PI,
      0.421 - (camera.pitch - 0.08) * 0.82 + 0.01 * game.y,
    )
  }
}

interface Plant {
  x: number
  y: number
  z: number
  w: number
  h: number
  yaw: number
  tint: number
}

/** A flower patch is a single instanced draw per atlas tile, including wind. */
export class Garden {
  private batches: Plant[][] = Array.from({ length: 6 }, () => [])
  private clock = { value: 0 }

  place(kind: number, x: number, y: number, z: number, h: number, yaw = 0, tint = 1, stretch = 1) {
    this.batches[kind].push({ x, y, z, w: h * stretch * 1.21, h, yaw, tint })
  }

  build(parent: Group, art: Art) {
    for (const [i, plants] of this.batches.entries()) {
      if (!plants.length)
        continue
      const tree = i >= 4
      const geometry = tree ? tile(i - 4, 2, 0.094, 0.931) : tile(i, 4, 0.136, 0.717)
      geometry.translate(0, 0.5, 0)
      const material = this.leaves(tree ? art.woods : art.plants, tree)
      const mesh = new InstancedMesh(geometry, material, plants.length)
      const transform = new Transform()
      const colour = new Color()
      plants.forEach((p, j) => {
        transform.position.set(p.x, p.y - 0.015, p.z)
        transform.rotation.y = p.yaw
        transform.scale.set(p.w, p.h, 1)
        transform.updateMatrix()
        mesh.setMatrixAt(j, transform.matrix)
        mesh.setColorAt(j, colour.setScalar(p.tint))
      })
      parent.add(mesh)
    }
    this.batches = []
    const clock = this.clock
    return (time: number) => {
      clock.value = time
    }
  }

  private leaves(map: Texture, tree: boolean) {
    const material = new MeshBasicMaterial({
      map,
      side: DoubleSide,
      alphaTest: 0.45,
      alphaToCoverage: true,
    })
    const clock = this.clock
    material.customProgramCacheKey = () => tree ? 'tree' : 'flora'
    material.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = clock
      shader.vertexShader = `uniform float breeze;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float gust = sin(breeze * 1.55 + dot(instanceMatrix[3].xz, vec2(.68, .49)));
        transformed.x += .043 * position.y * gust / max(1., length(instanceMatrix[1].xyz));`,
      )
      // Keep the trunk upright in world space, but turn the broad canopy
      // towards the lens. A near tree must never fill the player's view.
      if (tree) {
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
          mat4 local = modelViewMatrix * instanceMatrix;
          vec4 mvPosition = local * vec4(0., transformed.y, 0., 1.);
          float clearView = smoothstep(0.82, 1., local[3].z * projectionMatrix[2].w + projectionMatrix[3].w);
          mvPosition.x += transformed.x * length(local[0].xyz) * clearView;
          gl_Position = projectionMatrix * mvPosition;`)
      }
    }
    return material
  }
}
