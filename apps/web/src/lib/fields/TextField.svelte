<script lang="ts">
  let {
    id,
    label,
    value,
    multiline = false,
    rows = 3,
    oninput,
  }: {
    id: string
    label: string
    value: string
    multiline?: boolean
    rows?: number
    oninput: (value: string) => void
  } = $props()

  /**
   * Reports the text after each change, except in the middle of typing with an input method, where
   * the text is only final when the composition ends.
   *
   * @param event The input event.
   * @param text The field's text.
   */
  function onInput(event: Event, text: string): void {
    if (event instanceof InputEvent && event.isComposing) return
    oninput(text)
  }
</script>

<div class="field">
  <label for={id}>{label}</label>
  {#if multiline}
    <textarea
      {id}
      {rows}
      {value}
      oninput={(event) => onInput(event, event.currentTarget.value)}
      oncompositionend={(event) => oninput(event.currentTarget.value)}></textarea>
  {:else}
    <input
      {id}
      type="text"
      {value}
      oninput={(event) => onInput(event, event.currentTarget.value)}
      oncompositionend={(event) => oninput(event.currentTarget.value)}
    />
  {/if}
</div>
