<script lang="ts">
  import { tick } from 'svelte'

  let {
    id,
    label,
    value,
    min,
    optional = false,
    onchange,
  }: {
    id: string
    label: string
    value: number | undefined
    min?: number
    optional?: boolean
    onchange: (value: number | undefined) => void
  } = $props()

  let input = $state<HTMLInputElement>()

  /**
   * Reports a whole number, or an empty field if that is allowed, once the person has finished with
   * the field. Then shows what the dungeon ended up with, which may differ if the change was refused
   * or adjusted.
   */
  async function commit(): Promise<void> {
    const text = input?.value.trim() ?? ''
    if (text === '') {
      if (optional) onchange(undefined)
    } else {
      const parsed = Number(text)
      if (Number.isInteger(parsed)) onchange(parsed)
    }
    await tick()
    if (input !== undefined) input.value = value === undefined ? '' : String(value)
  }
</script>

<div class="field">
  <label for={id}>{label}</label>
  <input
    {id}
    bind:this={input}
    type="number"
    inputmode="numeric"
    {min}
    value={value ?? ''}
    onchange={() => void commit()}
  />
</div>
