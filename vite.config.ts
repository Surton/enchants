import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

/** The enchanter's name from site.config.json into index.html (%CHARACTER%): the title and the
 *  description a link preview shows before the page runs. */
function characterInHtml(): Plugin {
  const file = resolve(import.meta.dirname, "site.config.json")
  return {
    name: "character-in-html",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const { character } = JSON.parse(readFileSync(file, "utf8")) as {
          character: string
        }
        return html.replaceAll("%CHARACTER%", character)
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative paths: the site works at any address (https://<login>.github.io/enchants/ too).
  base: "./",
  plugins: [react(), tailwindcss(), characterInHtml()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
})
