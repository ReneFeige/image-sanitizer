import react from '@vitejs/plugin-react'
import { defineConfig, configDefaults } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    license: {
      fileName: 'THIRD_PARTY_LICENSES.md',
    },
    rolldownOptions: {
      output: {
        postBanner:
          '/*! See THIRD_PARTY_LICENSES.md for third-party license information. */',
      },
    },
  },
  test: {
    environment: 'jsdom',
    exclude: [...configDefaults.exclude, 'tests/browser/**'],
  },
})
