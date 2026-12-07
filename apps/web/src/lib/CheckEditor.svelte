<script lang="ts">
  import { ABILITIES, formatCheck, resolveCheckTarget, type Check } from '@utd/core'
  import { KNOWN_SKILLS, formatTagList, parseTagList, updateCheck } from '../editor/checkEdits.ts'
  import CommitField from './fields/CommitField.svelte'
  import NumberField from './fields/NumberField.svelte'

  let {
    idPrefix,
    abilityId,
    check,
    tier,
    onchange,
  }: {
    idPrefix: string
    abilityId?: string
    check: Check
    tier: number
    onchange: (check: Check) => void
  } = $props()

  const defaultTarget = $derived(resolveCheckTarget({ ability: check.ability, tags: [] }, tier))
  const reading = $derived(formatCheck({ ...check, target: resolveCheckTarget(check, tier) }))

  /**
   * Applies the ability chosen in the selector.
   *
   * @param event The change event of the selector.
   */
  function chooseAbility(event: Event & { currentTarget: HTMLSelectElement }): void {
    const ability = ABILITIES.find((candidate) => candidate === event.currentTarget.value)
    if (ability !== undefined) onchange(updateCheck(check, { ability }))
  }
</script>

<div role="group" aria-label="Check">
  <div class="field">
    <label for={abilityId ?? `${idPrefix}-ability`}>Ability</label>
    <select id={abilityId ?? `${idPrefix}-ability`} value={check.ability} onchange={chooseAbility}>
      {#each ABILITIES as ability (ability)}
        <option value={ability}>{ability}</option>
      {/each}
    </select>
  </div>

  <CommitField
    id="{idPrefix}-skill"
    label="Skill (optional)"
    list="{idPrefix}-skills"
    value={check.skill ?? ''}
    oncommit={(text) => onchange(updateCheck(check, { skill: text }))}
  />
  <datalist id="{idPrefix}-skills">
    {#each KNOWN_SKILLS as skill (skill)}
      <option value={skill}></option>
    {/each}
  </datalist>

  <NumberField
    id="{idPrefix}-target"
    label="Target number (default {defaultTarget})"
    value={check.target}
    min={1}
    optional
    onchange={(target) => onchange(updateCheck(check, { target: target ?? null }))}
  />

  <CommitField
    id="{idPrefix}-tags"
    label="Tags"
    hint="Separate tags with commas. Common tags: SLOW, LOUD, HARMFUL, COSTLY, DAUNTING."
    value={formatTagList(check.tags)}
    oncommit={(text) => onchange(updateCheck(check, { tags: parseTagList(text) }))}
  />

  <p class="reading">Reads as: <strong>{reading}</strong></p>
</div>

<style>
  .reading {
    margin: var(--space-2) 0;
  }
</style>
