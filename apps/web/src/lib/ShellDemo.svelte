<script lang="ts">
  import { announcer, commands, notices, platform } from '../app/services.ts'
  import { formatShortcut, parseShortcut } from '../commands/shortcuts.ts'

  const SHORTCUT = 'Alt+Shift+N'
  const shortcutText = formatShortcut(parseShortcut(SHORTCUT), platform)

  /**
   * Shows a notice with an Undo button, the way a change of entrance room will.
   */
  function showNotice(): void {
    notices.show({
      kind: 'info',
      message: 'The entrance is now room 3.',
      action: {
        label: 'Undo',
        run: () => announcer.announce('Undone. The entrance is room 1 again.'),
      },
    })
  }

  $effect(() =>
    commands.register({
      id: 'demo.show-notice',
      group: 'Demo',
      label: 'Show a notice with an Undo action',
      shortcut: SHORTCUT,
      run: showNotice,
    }),
  )
</script>

<section aria-labelledby="demo-heading">
  <h2 id="demo-heading">Announcements, notices and commands</h2>
  <p>A preview of the pieces that every screen will use.</p>
  <div class="buttons">
    <button type="button" onclick={() => announcer.announce('Saved.')}>Announce something</button>
    <button type="button" aria-keyshortcuts={SHORTCUT} onclick={showNotice}>
      Show a notice with Undo ({shortcutText})
    </button>
  </div>
</section>

<style>
  section {
    background: var(--color-surface-raised);
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-4);
    max-width: 40rem;
    margin-top: var(--space-5);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  button {
    min-height: var(--target-min);
    background: var(--color-accent);
    color: var(--color-text-on-accent);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-radius: var(--radius);
    padding: 0 var(--space-4);
    font: inherit;
    cursor: pointer;
  }
</style>
