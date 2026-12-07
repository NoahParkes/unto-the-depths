<script lang="ts">
  import type { NoticeKind } from '../announce/notices.ts'
  import { notices } from '../app/services.ts'
  import { noticesState } from '../app/state.svelte.ts'

  const KIND_LABELS: Record<NoticeKind, string> = {
    info: 'Info',
    success: 'Success',
    warning: 'Warning',
    error: 'Error',
  }
</script>

{#if noticesState.current.length > 0}
  <section class="notices" aria-label="Notifications">
    <ul>
      {#each noticesState.current as notice (notice.id)}
        <li
          class="notice {notice.kind}"
          onmouseenter={() => notices.hold(notice.id)}
          onmouseleave={() => notices.release(notice.id)}
          onfocusin={() => notices.hold(notice.id)}
          onfocusout={() => notices.release(notice.id)}
        >
          <p>
            <strong>{KIND_LABELS[notice.kind]}:</strong>
            {notice.message}
          </p>
          <div class="buttons">
            {#if notice.action}
              <button type="button" onclick={() => notices.runAction(notice.id)}>
                {notice.action.label}
              </button>
            {/if}
            <button
              type="button"
              aria-label="Dismiss notification"
              onclick={() => notices.dismiss(notice.id)}
            >
              ×
            </button>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .notices {
    position: fixed;
    right: var(--space-4);
    bottom: var(--space-4);
    z-index: 10;
    max-width: min(26rem, calc(100vw - 2 * var(--space-4)));
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }

  .notice {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    background: var(--color-surface-raised);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-left-width: 0.5rem;
    padding: var(--space-3);
  }

  .notice.success {
    border-left-color: var(--color-success);
  }

  .notice.warning {
    border-left-color: var(--color-warning);
  }

  .notice.error {
    border-left-color: var(--color-danger);
  }

  p {
    margin: 0;
  }

  .buttons {
    display: flex;
    gap: var(--space-2);
  }

  button {
    min-height: var(--target-min);
    min-width: var(--target-min);
    background: var(--color-surface-sunken);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-radius: var(--radius);
    padding: 0 var(--space-3);
    font: inherit;
    cursor: pointer;
  }

  @media print {
    .notices {
      display: none;
    }
  }
</style>
