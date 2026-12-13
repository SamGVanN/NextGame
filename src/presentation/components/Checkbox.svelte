<!--
  Checkbox
  A labelled check box. `checked` is bindable.
-->
<script lang="ts">
  interface Props {
    label: string;
    checked: boolean;
    disabled?: boolean;
    onchange?: (checked: boolean) => void;
  }

  let { label, checked = $bindable(), disabled = false, onchange }: Props = $props();

  function handleChange(event: Event & { currentTarget: HTMLInputElement }): void {
    checked = event.currentTarget.checked;
    onchange?.(checked);
  }
</script>

<label class={['inline-flex items-center gap-2 text-sm text-ink', disabled && 'opacity-50']}>
  <input type="checkbox" {checked} {disabled} onchange={handleChange} class="size-4 accent-accent" />
  {label}
</label>
