<!--
  Select
  A labelled drop-down list with one choice. `value` is bindable; null means no choice, offered
  only when `noneLabel` is given. `missing` points out a choice still to make, under the list.
-->
<script lang="ts">
  /**
   * A choice of the list
   * @interface
   */
  interface Option {
    value: string;
    label: string;
  }

  interface Props {
    label: string;
    options: readonly Option[];
    value: string | null;
    /** Label of the "no choice" entry; without it a choice is required */
    noneLabel?: string;
    disabled?: boolean;
    /** Shown under the list, highlighted, while no choice is made: the field is still to fill in */
    missing?: string | undefined;
    onchange?: (value: string | null) => void;
  }

  let { label, options, value = $bindable(), noneLabel, disabled = false, missing, onchange }: Props = $props();

  const id = $props.id();
  const hintId = `${id}-missing`;
  const pointedOut = $derived(missing !== undefined && value === null);

  function handleChange(event: Event & { currentTarget: HTMLSelectElement }): void {
    const selected = event.currentTarget.value;
    value = selected === '' ? null : selected;
    onchange?.(value);
  }
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="text-sm font-medium text-ink-muted">{label}</label>
  <select
    {id}
    {disabled}
    value={value ?? ''}
    onchange={handleChange}
    aria-describedby={pointedOut ? hintId : undefined}
    class={[
      'rounded-card border bg-panel px-2 py-1.5 text-sm text-ink disabled:opacity-50',
      pointedOut ? 'border-warning' : 'border-line',
    ]}
  >
    {#if noneLabel !== undefined || value === null}
      <option value="">{noneLabel ?? ''}</option>
    {/if}
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
  {#if pointedOut}
    <p id={hintId} class="text-xs font-medium text-warning">{missing}</p>
  {/if}
</div>
