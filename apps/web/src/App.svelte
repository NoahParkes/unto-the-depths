<script lang="ts">
  import { tick } from 'svelte'
  import { commands, platform, router, settings } from './app/services.ts'
  import { routerState, settingsState } from './app/state.svelte.ts'
  import { commandMayRun, shouldHandleKey } from './commands/keyboard.ts'
  import LiveRegion from './lib/LiveRegion.svelte'
  import NoticeList from './lib/NoticeList.svelte'
  import SiteHeader from './lib/SiteHeader.svelte'
  import DesignPage from './pages/DesignPage.svelte'
  import EditorPage from './pages/EditorPage.svelte'
  import LibraryPage from './pages/LibraryPage.svelte'
  import NotFoundPage from './pages/NotFoundPage.svelte'
  import SettingsPage from './pages/SettingsPage.svelte'
  import TemplatesPage from './pages/TemplatesPage.svelte'
  import { moveFocusToMainHeading, shouldMoveFocus } from './router/focus.ts'
  import { NAV_ITEMS } from './router/navigation.ts'
  import { pageTitle, type Route } from './router/routes.ts'
  import { SETTINGS_STORAGE_KEY } from './settings/constants.ts'
  import { resolveTheme } from './settings/settings.ts'
  import PrintPage from './pages/PrintPage.svelte'

  const contrastQuery = window.matchMedia('(prefers-contrast: more)')
  let prefersMoreContrast = $state(contrastQuery.matches)
  let mainElement = $state<HTMLElement>()
  let previousRoute: Route | undefined

  const route = $derived(routerState.current)
  const themeId = $derived(resolveTheme(settingsState.current.theme, prefersMoreContrast))

  /**
   * Moves focus to the main content when the skip link is used. The link keeps a real address, but
   * following it would change the page's hash, which the router would read as an unknown page.
   *
   * @param event The click on the skip link.
   */
  function skipToMain(event: MouseEvent): void {
    event.preventDefault()
    mainElement?.focus()
  }

  $effect(() => {
    document.documentElement.dataset['theme'] = themeId
  })

  $effect(() => {
    const current = route
    const before = previousRoute
    previousRoute = current
    document.title = pageTitle(current)
    if (!shouldMoveFocus(before, current)) return
    void tick().then(() => moveFocusToMainHeading())
  })

  $effect(() => {
    const removers = NAV_ITEMS.map((item) =>
      commands.register({
        id: `navigate.${item.id}`,
        group: 'Navigation',
        label: `Go to ${item.label}`,
        run: () => router.navigate(item.route),
      }),
    )
    return () => {
      for (const remove of removers) remove()
    }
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
      if (command === undefined || !commandMayRun(command, target)) return
      event.preventDefault()
      commands.run(command.id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
</script>

<SiteHeader {route} onskip={skipToMain} />

<main id="main" tabindex="-1" bind:this={mainElement}>
  {#if route.name === 'library'}
    <LibraryPage />
  {:else if route.name === 'templates'}
    <TemplatesPage />
  {:else if route.name === 'settings'}
    <SettingsPage />
  {:else if route.name === 'design'}
    <DesignPage />
  {:else if route.name === 'editor'}
    <EditorPage {route} />
  {:else if route.name === 'print'}
    <PrintPage {route} />
  {:else}
    <NotFoundPage path={route.path} />
  {/if}
</main>

<NoticeList />
<LiveRegion />

<style>
  main {
    padding: var(--space-5);
    max-width: 60rem;
    margin-inline: auto;
  }

  main:focus-visible {
    outline: none;
  }

  @media print {
    main {
      padding: 0;
      max-width: none;
    }
  }
</style>
