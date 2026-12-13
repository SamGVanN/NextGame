<!--
  MultiSelect
  A labelled list with several choices, folded under a summary of the selection. `values` is
  bindable and keeps the order of the options.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';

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
    values: readonly string[];
    disabled?: boolean;
    onchange?: (values: string[]) => void;
  }

  let { label, options, values = $bindable(), disabled = false, onchange }: Props = $props();

  const summary = $derived(values.length === 0 ? t.common.noSelection : t.common.selected(values.length));

  function toggle(value: string, checked: boolean): void {
    const next = options
      .map((option) => option.value)
      .filter((candidate) => (candidate === value ? checked : values.includes(candidate)));
    values = next;
    onchange?.(next);
  }
</script>

<fieldset class="flex flex-col gap-1" {disabled}>
  <legend class="mb-1 text-sm font-medium text-ink-muted">{label}</legend>
  <details class="rounded-card border border-line bg-panel text-sm">
    <summary class="cursor-pointer px-2 py-1.5 text-ink">{summary}</summary>
    <ul class="max-h-60 overflow-y-auto border-t border-line px-2 py-1">
      {#each options as option (option.value)}
        <li>
          <label class="flex items-center gap-2 py-0.5">
            <input
              type="checkbox"
              checked={values.includes(option.value)}
              onchange={(event) => toggle(option.value, event.currentTarget.checked)}
            />
            {option.label}
          </label>
        </li>
      {/each}
    </ul>
  </details>
</fieldset>
