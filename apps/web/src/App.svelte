<script lang="ts">
  import { CURRENT_SCHEMA_VERSION } from '@utd/core'
  import { commands, platform, settings } from './app/services.ts'
  import { settingsState } from './app/state.svelte.ts'
  import { shouldHandleKey } from './commands/keyboard.ts'
  import LiveRegion from './lib/LiveRegion.svelte'
  import NoticeList from './lib/NoticeList.svelte'
  import ShellDemo from './lib/ShellDemo.svelte'
  import TokenGallery from './lib/TokenGallery.svelte'
  import { SETTINGS_STORAGE_KEY } from './settings/constants.ts'
  import { resolveTheme } from './settings/settings.ts'

  const title = 'Unto the Depths'
  const contrastQuery = window.matchMedia('(prefers-contrast: more)')
  let prefersMoreContrast = $state(contrastQuery.matches)

  const themeId = $derived(resolveTheme(settingsState.current.theme, prefersMoreContrast))

  $effect(() => {
    document.documentElement.dataset['theme'] = themeId
  })

  $effect(() => {
    const onChange = (event: MediaQueryListEvent): void => {
      prefersMoreContrast = event.matches
    }
    contrastQuery.addEventListener('change', onChange)
    return () => contrastQuery.removeEventListener('change', onChange)
  })

  $effect(() => {
    const onStorage = (event: StorageEvent): void => {
      if (event.key === null || event.key === SETTINGS_STORAGE_KEY) settings.reload()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  })

  $effect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (!shouldHandleKey(event, target)) return
      const command = commands.findByKeyEvent(event, platform)
      if (command === undefined) return
      event.preventDefault()
      commands.run(command.id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
</script>

<main>
  <h1>{title}</h1>
  <p>Under construction.</p>
  <p>Document schema version: {CURRENT_SCHEMA_VERSION}</p>
  <TokenGallery />
  <ShellDemo />
</main>

<NoticeList />
<LiveRegion />

<style>
  main {
    padding: var(--space-5);
  }
</style>
