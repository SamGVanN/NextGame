<!--
  Select
  A labelled drop-down list with one choice. `value` is bindable; null means no choice, offered
  only when `noneLabel` is given.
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
    onchange?: (value: string | null) => void;
  }

  let { label, options, value = $bindable(), noneLabel, disabled = false, onchange }: Props = $props();

  const id = $props.id();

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
    class="rounded-card border border-line bg-panel px-2 py-1.5 text-sm text-ink disabled:opacity-50"
  >
    {#if noneLabel !== undefined || value === null}
      <option value="">{noneLabel ?? ''}</option>
    {/if}
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
</div>
