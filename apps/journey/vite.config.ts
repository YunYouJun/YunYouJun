import { advScriptPlugin } from '@advjs/core/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { journeyTheatreSource } from './src/story/compile.ts'

export default defineConfig({
  base: './',
  plugins: [
    advScriptPlugin({
      resolveSource({ path, code }) {
        return path.endsWith('/theatre.adv.md') ? journeyTheatreSource(code) : null
      },
    }),
    vue(),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js/ },
            { name: 'three-webgl', test: /three\.module\.js/ },
          ],
        },
      },
    },
  },
})
