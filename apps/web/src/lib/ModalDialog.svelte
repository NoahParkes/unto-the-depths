<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    open,
    labelledBy,
    onclose,
    children,
  }: { open: boolean; labelledBy: string; onclose: () => void; children: Snippet } = $props()

  let dialog = $state<HTMLDialogElement>()

  // The browser's own modal dialog traps focus, closes on Escape, hides the page from assistive
  // technology and returns focus to whatever opened it. The content is only drawn while open, so
  // fields start fresh each time. The element marked data-autofocus gets focus when the dialog opens.
  $effect(() => {
    if (dialog === undefined) return
    if (open && !dialog.open) {
      dialog.showModal()
      const target = dialog.querySelector<HTMLElement>('[data-autofocus]')
      target?.focus()
      if (target instanceof HTMLInputElement) target.select()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  })
</script>

<dialog bind:this={dialog} aria-labelledby={labelledBy} {onclose}>
  {#if open}
    {@render children()}
  {/if}
</dialog>

<style>
  dialog {
    background: var(--color-surface-raised);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    padding: var(--space-5);
    width: min(32rem, calc(100vw - 2 * var(--space-4)));
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 0.7);
  }
</style>
