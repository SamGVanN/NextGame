<!--
  TextField
  A labelled one-line text input. `value` is bindable. The date type gives an ISO YYYY-MM-DD value,
  or '' when empty.
-->
<script lang="ts">
  interface Props {
    label: string;
    value: string;
    type?: 'text' | 'date' | 'url' | 'search';
    placeholder?: string;
    /** Marks the field as required; the form decides what happens when it is empty */
    required?: boolean;
    disabled?: boolean;
    /** Help shown below the field */
    hint?: string;
    oninput?: (value: string) => void;
    onkeydown?: (event: KeyboardEvent) => void;
  }

  let {
    label,
    value = $bindable(),
    type = 'text',
    placeholder,
    required = false,
    disabled = false,
    hint,
    oninput,
    onkeydown,
  }: Props = $props();

  const id = $props.id();

  function handleInput(event: Event & { currentTarget: HTMLInputElement }): void {
    value = event.currentTarget.value;
    oninput?.(value);
  }
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="text-sm font-medium text-ink-muted">
    {label}{#if required}<span aria-hidden="true" class="text-danger"> *</span>{/if}
  </label>
  <input
    {id}
    {type}
    {placeholder}
    {required}
    {disabled}
    {value}
    aria-describedby={hint === undefined ? undefined : `${id}-hint`}
    oninput={handleInput}
    {onkeydown}
    class="rounded-card border border-line bg-panel px-2 py-1.5 text-sm text-ink disabled:opacity-50"
  />
  {#if hint !== undefined}
    <p id="{id}-hint" class="text-xs text-ink-muted">{hint}</p>
  {/if}
</div>
