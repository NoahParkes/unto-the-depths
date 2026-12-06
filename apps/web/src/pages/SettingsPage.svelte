<script lang="ts">
  import { notices, settings } from '../app/services.ts'
  import { settingsState } from '../app/state.svelte.ts'
  import PageHeading from '../lib/PageHeading.svelte'
  import { THEME_PREFERENCES } from '../settings/constants.ts'
  import { THEMES } from '../theme/themes.ts'

  const persisting = $derived.by(() => {
    void settingsState.current
    return settings.isPersisting()
  })

  /**
   * Saves the theme the person chose in the selector.
   *
   * @param event The change event of the selector.
   */
  function chooseTheme(event: Event & { currentTarget: HTMLSelectElement }): void {
    const choice = THEME_PREFERENCES.find((preference) => preference === event.currentTarget.value)
    if (choice !== undefined) settings.update({ theme: choice })
  }

  /**
   * Puts every setting back to its default and says so.
   */
  function reset(): void {
    settings.reset()
    notices.show({ kind: 'success', message: 'Settings reset to defaults.', timeoutMs: 8000 })
  }
</script>

<PageHeading>Settings</PageHeading>

{#if !persisting}
  <p class="warning">
    <strong>Warning:</strong> Your browser is blocking storage, so these settings will be lost when you
    close this tab.
  </p>
{/if}

<div class="field">
  <label for="theme-select">Theme</label>
  <select id="theme-select" value={settingsState.current.theme} onchange={chooseTheme}>
    <option value="auto">Match system contrast</option>
    {#each THEMES as theme (theme.id)}
      <option value={theme.id}>{theme.label}</option>
    {/each}
  </select>
  <p id="theme-help">
    The high-contrast theme is pure black and white with saturated colours. Matching the system
    switches to it when your device asks for more contrast.
  </p>
</div>

<div class="field">
  <div class="check">
    <input
      id="reduce-effects"
      type="checkbox"
      checked={settingsState.current.reduceEffects}
      onchange={(event) => settings.update({ reduceEffects: event.currentTarget.checked })}
    />
    <label for="reduce-effects">Reduce visual effects</label>
  </div>
  <p>Leaves out decorative textures and effects.</p>
</div>

<div class="field">
  <div class="check">
    <input
      id="show-hints"
      type="checkbox"
      checked={settingsState.current.showHints}
      onchange={(event) => settings.update({ showHints: event.currentTarget.checked })}
    />
    <label for="show-hints">Show hints and guides</label>
  </div>
  <p>Small, dismissible tips that appear as you use the app.</p>
</div>

<button type="button" onclick={reset}>Reset all settings</button>

<style>
  .field {
    margin-block: var(--space-5);
    max-width: 40rem;
  }

  .field p {
    margin: var(--space-2) 0 0;
    color: var(--color-text-muted);
  }

  .check {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  input[type='checkbox'] {
    width: 1.5rem;
    height: 1.5rem;
    accent-color: var(--color-accent-text);
  }

  label {
    font-weight: bold;
  }

  select,
  button {
    min-height: var(--target-min);
    background: var(--color-surface-sunken);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-radius: var(--radius);
    padding: 0 var(--space-4);
    font: inherit;
  }

  select {
    margin-inline-start: var(--space-3);
  }

  button {
    cursor: pointer;
  }

  .warning {
    border: var(--border-width-strong) solid var(--color-warning);
    padding: var(--space-3);
    max-width: 40rem;
  }
</style>
