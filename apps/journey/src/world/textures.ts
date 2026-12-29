import { DataTexture, MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import adv from '../art/adv.svg'
import cook from '../art/cook.svg'
import element from '../art/element.svg'
import flora from '../art/flora.webp'
import grass from '../art/grass.webp'
import keepsakes from '../art/keepsakes.webp'
import plane from '../art/plane.svg'
import stone from '../art/stone.webp'
import together from '../art/together.webp'
import trees from '../art/trees.webp'
import valaxy from '../art/valaxy.png'
import valley from '../art/valley.webp'
import { smooth } from '../game/level'

export async function loadArt() {
  const loader = new TextureLoader()
  const [sky, rock, plants, woods, items, turf, novel, blog, food, photo, ep, paper] = await Promise.all(
    [valley, stone, flora, trees, keepsakes, grass, adv, valaxy, cook, together, element, plane].map(async (url) => {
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
  return { sky, rock, plants, woods, items, soft, turf, novel, blog, food, photo, ep, paper }
}

export type Art = Awaited<ReturnType<typeof loadArt>>
