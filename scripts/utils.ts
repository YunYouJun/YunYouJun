import consola from 'consola'

export interface SkillIconsOptions {
  icons: string[]
  perline?: number
  height?: number
  theme?: 'dark' | 'light'
  extraIcons?: { name: string, url: string }[]
}

/**
 * Generate skillicons.dev image tag and optional extra icons
 * https://skillicons.dev
 */
export function generateSkillIconsImg({
  icons,
  perline = 17,
  height = 24,
  theme,
  extraIcons = [],
}: SkillIconsOptions) {
  const params = new URLSearchParams({
    i: icons.join(','),
    perline: String(perline),
  })
  if (theme)
    params.set('theme', theme)

  const tags = [
    `<img height="${height}" src="https://skillicons.dev/icons?${params.toString()}" alt="Tech Stack" />`,
    ...extraIcons.map(
      icon => `<img height="${height}" src="${icon.url}" alt="${icon.name}" />`,
    ),
  ]
  const html = tags.join('\n')
  consola.info(html)
  return html
}
