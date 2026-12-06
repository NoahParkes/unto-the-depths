<script lang="ts">
  import { settings } from '../app/services.ts'
  import { settingsState } from '../app/state.svelte.ts'
  import { cssVariableName } from '../theme/css.ts'
  import { THEME_PREFERENCES } from '../settings/constants.ts'
  import { THEMES } from '../theme/themes.ts'
  import { COLOR_ROLES } from '../theme/tokens.ts'

  /**
   * Saves the theme the person chose in the selector.
   *
   * @param event The change event of the selector.
   */
  function choose(event: Event & { currentTarget: HTMLSelectElement }): void {
    const choice = THEME_PREFERENCES.find((preference) => preference === event.currentTarget.value)
    if (choice !== undefined) settings.update({ theme: choice })
  }
</script>

<section aria-labelledby="gallery-heading">
  <h2 id="gallery-heading">Design tokens</h2>
  <p>A preview of the colour roles. Meaning is never carried by colour alone.</p>

  <div class="picker">
    <label for="theme-select">Theme</label>
    <select id="theme-select" value={settingsState.current.theme} onchange={choose}>
      <option value="auto">Match system contrast</option>
      {#each THEMES as theme (theme.id)}
        <option value={theme.id}>{theme.label}</option>
      {/each}
    </select>
  </div>

  <h3>Colour roles</h3>
  <ul class="swatches">
    {#each COLOR_ROLES as role (role)}
      <li>
        <span
          class="swatch"
          style:background-color={`var(${cssVariableName(role)})`}
          aria-hidden="true"
        ></span>
        <code>{role}</code>
      </li>
    {/each}
  </ul>

  <h3>Room markers</h3>
  <ul class="markers">
    <li><span class="marker" style:--marker="var(--color-dark)">(D)</span> Room without light</li>
    <li><span class="marker" style:--marker="var(--color-trap)">(T)</span> Room trap</li>
    <li><span class="marker" style:--marker="var(--color-encounter)">(E)</span> Encounter</li>
    <li>
      <span class="marker" style:--marker="var(--color-sign)">Sign</span> Clue about a connected room
    </li>
  </ul>
</section>

<style>
  section {
    background: var(--color-surface-raised);
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-4);
    max-width: 40rem;
  }

  .picker {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  select {
    min-height: var(--target-min);
    background: var(--color-surface-sunken);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-radius: var(--radius);
    padding: 0 var(--space-3);
    font: inherit;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
  }

  .swatches li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .swatch {
    width: 1.5rem;
    height: 1.5rem;
    border: var(--border-width) solid var(--color-border-strong);
  }

  .markers li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .marker {
    border: var(--border-width-strong) solid var(--marker);
    padding: 0 var(--space-2);
    font-weight: bold;
  }
</style>
