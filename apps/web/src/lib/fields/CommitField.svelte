<script lang="ts">
  import { tick } from 'svelte'

  let {
    id,
    label,
    value,
    hint,
    list,
    oncommit,
  }: {
    id: string
    label: string
    value: string
    hint?: string
    list?: string
    oncommit: (text: string) => void
  } = $props()

  let input = $state<HTMLInputElement>()

  /**
   * Reports the text once the person has finished with the field, then shows what the dungeon ended
   * up with, which differs when the text was refused or tidied.
   */
  async function commit(): Promise<void> {
    if (input === undefined) return
    oncommit(input.value)
    await tick()
    if (input !== undefined) input.value = value
  }
</script>

<div class="field">
  <label for={id}>{label}</label>
  <input
    {id}
    bind:this={input}
    type="text"
    {value}
    {list}
    aria-describedby={hint === undefined ? undefined : `${id}-hint`}
    onchange={() => void commit()}
  />
  {#if hint !== undefined}
    <p id="{id}-hint" class="hint">{hint}</p>
  {/if}
</div>

<style>
  .hint {
    margin: var(--space-2) 0 0;
    color: var(--color-text-muted);
  }
</style>
