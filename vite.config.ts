import { defineConfig } from "vite"
import kiru from "vite-plugin-kiru"

export default defineConfig({
  resolve: {
    alias: {
      "$/*": "./src/*",
    },
  },
  plugins: [kiru({ devtools: true })],
})
