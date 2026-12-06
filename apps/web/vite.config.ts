import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, type Plugin } from 'vite'
import { buildStylesheet } from './src/theme/css.ts'
import { THEMES } from './src/theme/themes.ts'

/**
 * A plugin that writes the generated theme stylesheet into the head of the page, ahead of
 * everything else. Because it is part of the HTML, the colours are there from the first paint, with
 * no flash and no script needed, and switching themes is only a change to the `data-theme`
 * attribute. If the site is ever served with a content security policy, the stylesheet's hash can
 * be allowed, or this can write a file instead.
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
      ]
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [svelte(), themeStyles()],
})
