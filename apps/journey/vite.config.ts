import templateCompilerOptions from '@tresjs/core/template-compiler-options'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [vue(templateCompilerOptions)],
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
