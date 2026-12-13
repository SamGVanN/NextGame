<!-- Test-only component for Select.spec.ts and MultiSelect.spec.ts: binds the values and shows them -->
<script lang="ts">
  import MultiSelect from '$presentation/components/MultiSelect.svelte';
  import Select from '$presentation/components/Select.svelte';

  const OPTIONS = [
    { value: 'pc', label: 'PC' },
    { value: 'switch', label: 'Switch' },
  ];
  const MODES = [
    { value: 'solo', label: 'Solo' },
    { value: 'coop', label: 'Co-op' },
    { value: 'pvp', label: 'PvP' },
  ];

  let value = $state<string | null>('pc');
  let values = $state<string[]>([]);
</script>

<Select label="Platform" options={OPTIONS} bind:value />
<output data-testid="value">{value}</output>
<MultiSelect label="Modes" options={MODES} bind:values />
<output data-testid="values">{values.join(',')}</output>
