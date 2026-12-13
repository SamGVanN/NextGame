<!--
  NumberField
  A labelled number input. `value` is bindable; an empty field, or text that is not a number,
  gives null. Bounds and step guide the input: the use cases check the value.
-->
<script lang="ts">
  interface Props {
    label: string;
    value: number | null;
    min?: number;
    max?: number;
    step?: number;
    /** Unit shown after the field, such as "h" */
    unit?: string;
    disabled?: boolean;
    onchange?: (value: number | null) => void;
  }

  let { label, value = $bindable(), min, max, step, unit, disabled = false, onchange }: Props = $props();

  const id = $props.id();

  function handleInput(event: Event & { currentTarget: HTMLInputElement }): void {
    const read = event.currentTarget.valueAsNumber;
    value = Number.isFinite(read) ? read : null;
    onchange?.(value);
  }
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="text-sm font-medium text-ink-muted">{label}</label>
  <div class="flex items-center gap-1.5">
    <input
      {id}
      type="number"
      {min}
      {max}
      {step}
      {disabled}
      value={value ?? ''}
      oninput={handleInput}
      class="w-full min-w-0 rounded-card border border-line bg-panel px-2 py-1.5 text-sm text-ink disabled:opacity-50"
    />
    {#if unit !== undefined}
      <span class="text-sm text-ink-muted">{unit}</span>
    {/if}
  </div>
</div>
