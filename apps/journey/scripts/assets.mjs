import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

execFileSync(process.execPath, ['scripts/xiaoyun/fetch.mjs', 'src/art/models', ...process.argv.slice(2)], { stdio: 'inherit' })

const revision = 'fd5b134f33f17df30c2cb3c8955d227825609169'
const path = 'models/cloud/assets/cloud.glb'
const target = 'src/art/models/cloud.glb'
const local = join(process.env.YUN_REPO || '../../../yun', path)

function download() {
  if (process.argv.includes('--offline'))
    throw new Error('Set YUN_REPO to a local YunYouJun/yun checkout for offline cloud import.')
  const url = `https://raw.githubusercontent.com/YunYouJun/yun/${revision}/${path}`
  return execFileSync('curl', ['-fsSL', '--retry', '3', url])
}

function matches(data) {
  return createHash('sha256').update(data).digest('hex') === '6b238ff18d75843ac77af50ee221d12b1b5120ff893f0cffd6fe97a2021f2295'
}

if (existsSync(target)) {
  if (!matches(readFileSync(target)))
    throw new Error(`Unexpected ${target}, expected YunYouJun/yun@${revision}`)
}
else {
  const candidate = existsSync(local) && readFileSync(local)
  const data = candidate && matches(candidate) ? candidate : download()
  if (!matches(data))
    throw new Error('Cloud model SHA-256 mismatch')
  mkdirSync('src/art/models', { recursive: true })
  writeFileSync(target, data, { flag: 'wx' })
}
