<!--
  TextArea
  A labelled text input on several lines. `value` is bindable.
-->
<script lang="ts">
  interface Props {
    label: string;
    value: string;
    rows?: number;
    disabled?: boolean;
  }

  let { label, value = $bindable(), rows = 4, disabled = false }: Props = $props();

  const id = $props.id();
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="text-sm font-medium text-ink-muted">{label}</label>
  <textarea
    {id}
    {rows}
    {disabled}
    bind:value
    class="rounded-card border border-line bg-panel px-2 py-1.5 text-sm text-ink disabled:opacity-50"
  ></textarea>
</div>
