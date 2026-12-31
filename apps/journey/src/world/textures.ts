import { DataTexture, MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import adv from '../art/adv.svg'
import cocImg from '../art/coc.webp'
import cook from '../art/cook.svg'
import cspImg from '../art/csp.png'
import elementUiSvg from '../art/element-ui.svg'
import element from '../art/element.svg'
import fantasyStarImg from '../art/fantasy-star.png'
import flora from '../art/flora.webp'
import ghArcticImg from '../art/gh-arctic.webp'
import ghPullSharkImg from '../art/gh-pull-shark.webp'
import ghStarstruckImg from '../art/gh-starstruck.webp'
import grass from '../art/grass.webp'
import keepsakes from '../art/keepsakes.webp'
import overwatchSvg from '../art/overwatch.svg'
import pixiSvg from '../art/pixi.svg'
import plane from '../art/plane.svg'
import saiImg from '../art/sai.png'
import stone from '../art/stone.webp'
import together from '../art/together.webp'
import trees from '../art/trees.webp'
import valaxy from '../art/valaxy.png'
import { smooth } from '../game/level'

export async function loadArt(onProgress?: (loaded: number, total: number) => void, anisotropy = 4) {
  const loader = new TextureLoader()
  const urls = [stone, flora, trees, keepsakes, grass, adv, valaxy, cook, together, element, plane, fantasyStarImg, elementUiSvg, pixiSvg, cocImg, cspImg, overwatchSvg, saiImg, ghArcticImg, ghPullSharkImg, ghStarstruckImg]
  let loaded = 0
  const [rock, plants, woods, items, turf, novel, blog, food, photo, ep, paper, fantasyStar, elementUi, pixiLogo, cocLogo, cspLogo, overwatchLogo, saiLogo, ghArctic, ghPullShark, ghStarstruck] = await Promise.all(
    urls.map(async (url) => {
      const texture = await loader.loadAsync(url)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = anisotropy
      onProgress?.(++loaded, urls.length)
      return texture
    }),
  )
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
  return { rock, plants, woods, items, soft, turf, novel, blog, food, photo, ep, paper, fantasyStar, elementUi, pixiLogo, cocLogo, cspLogo, overwatchLogo, saiLogo, ghArctic, ghPullShark, ghStarstruck }
}

export type Art = Awaited<ReturnType<typeof loadArt>>
