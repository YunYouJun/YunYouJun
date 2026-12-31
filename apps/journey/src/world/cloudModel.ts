import type { Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const cache = new Map<string, Promise<Group>>()

export function loadCloudScene(url: string): Promise<Group> {
  let pending = cache.get(url)
  if (!pending) {
    pending = new GLTFLoader()
      .loadAsync(url)
      .then(gltf => gltf.scene)
      .catch((err) => {
        if (cache.get(url) === pending)
          cache.delete(url)
        throw err
      })
    cache.set(url, pending)
  }
  return pending.then(template => template.clone(true))
}

export function whenCloudModelLoaded(url: string): Promise<boolean> | undefined {
  const pending = cache.get(url)
  if (!pending)
    return undefined
  return pending.then(() => true, () => false)
}

export function clearCloudModelCache(): void {
  cache.clear()
}
