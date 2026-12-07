<script lang="ts">
  let {
    id,
    label,
    checked,
    onchange,
  }: { id: string; label: string; checked: boolean; onchange: (checked: boolean) => void } =
    $props()
</script>

<div class="check">
  <input
    {id}
    type="checkbox"
    {checked}
    onchange={(event) => onchange(event.currentTarget.checked)}
  />
  <label for={id}>{label}</label>
</div>
