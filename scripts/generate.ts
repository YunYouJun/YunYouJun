import fs from 'node:fs'

import { markdown } from '@yunyoujun/utils'
import consola from 'consola'
import { extraTechIcons, techStackIcons } from '../data/iconsList'
import { generateSkillIconsImg } from './utils'

const readmeFiles = ['README.md', 'README.zh-CN.md']
const techStackHtml = generateSkillIconsImg({
  icons: techStackIcons,
  perline: techStackIcons.length,
  height: 24,
  extraIcons: extraTechIcons,
})

for (const readmeFile of readmeFiles) {
  let readmeContent = fs.readFileSync(readmeFile, 'utf-8')
  readmeContent = markdown.injectContentBetweenTags(
    'tech-stack',
    readmeContent,
    techStackHtml,
  )
  if (readmeContent)
    fs.writeFileSync(readmeFile, readmeContent)
  consola.success(`Generate ${readmeFile} successfully!`)
}
