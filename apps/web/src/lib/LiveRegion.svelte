<script lang="ts">
  import { announcerState } from '../app/state.svelte.ts'
</script>

<div class="visually-hidden">
  <div role="status" aria-live="polite" aria-atomic="true">{announcerState.current.polite}</div>
  <div role="alert" aria-live="assertive" aria-atomic="true">
    {announcerState.current.assertive}
  </div>
</div>
