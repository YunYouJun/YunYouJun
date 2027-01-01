import type { Object3D, SkinnedMesh } from 'three'

/**
 * Freeze transforms on a static subtree after computing its initial world
 * matrices. Skinned meshes and nodes flagged with `userData.dynamic = true`
 * remain dynamic so their bones and animations keep updating normally.
 */
export function freezeStaticSubtree(root: Object3D): void {
  root.updateMatrixWorld(true)
  const visit = (obj: Object3D) => {
    if ((obj as SkinnedMesh).isSkinnedMesh || obj.userData.dynamicSubtree === true)
      return
    if (obj.userData.dynamic !== true)
      obj.matrixAutoUpdate = false
    const children = obj.children
    for (let i = 0, l = children.length; i < l; i++)
      visit(children[i])
  }
  visit(root)
}

/**
 * Update world matrices for visible subtrees only, skipping hidden branches
 * and avoiding redundant `updateMatrix()` / `multiplyMatrices()` calls on
 * frozen static nodes whose ancestors did not change.
 *
 * Delegates directly to Three.js's native `updateMatrixWorld` on `SkinnedMesh`
 * nodes so `bindMatrixInverse` and attached bone hierarchies stay exact.
 */
export function updateVisibleWorldMatrices(object: Object3D, parentDirty = false): void {
  if (!object.visible)
    return
  if ((object as SkinnedMesh).isSkinnedMesh) {
    object.updateMatrixWorld(parentDirty)
    return
  }
  let dirty = parentDirty
  if (object.matrixAutoUpdate) {
    object.updateMatrix()
    dirty = true
  }
  if (dirty || object.matrixWorldNeedsUpdate) {
    if (object.parent === null)
      object.matrixWorld.copy(object.matrix)
    else
      object.matrixWorld.multiplyMatrices(object.parent.matrixWorld, object.matrix)
    object.matrixWorldNeedsUpdate = false
    dirty = true
  }
  const children = object.children
  for (let i = 0, l = children.length; i < l; i++)
    updateVisibleWorldMatrices(children[i], dirty)
}
