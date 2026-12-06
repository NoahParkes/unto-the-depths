import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, type Plugin } from 'vite'
import { buildBootScript } from './src/settings/bootScript.ts'
import { buildStylesheet } from './src/theme/css.ts'
import { THEMES } from './src/theme/themes.ts'

/**
 * A plugin that writes the generated theme stylesheet and the boot script into the head of the page,
 * ahead of everything else. Because they are part of the HTML, the right colours are there from the
 * first paint, with no flash, and switching themes is only a change to the `data-theme` attribute.
 * If the site is ever served with a content security policy, the hashes of these two inline pieces
 * can be allowed, or this can write files instead.
 *
 * @returns The plugin.
 */
function themeStyles(): Plugin {
  return {
    name: 'utd-theme-styles',
    transformIndexHtml() {
      return [
        {
          tag: 'style',
          attrs: { id: 'utd-theme-styles' },
          children: buildStylesheet(THEMES),
          injectTo: 'head-prepend',
        },
        { tag: 'script', children: buildBootScript(), injectTo: 'head-prepend' },
      ]
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [svelte(), themeStyles()],
})
