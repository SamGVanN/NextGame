<!-- Test-only component for the field specs: binds each field and shows its value -->
<script lang="ts">
  import Checkbox from '$presentation/components/Checkbox.svelte';
  import ConfirmDialog from '$presentation/components/ConfirmDialog.svelte';
  import NumberField from '$presentation/components/NumberField.svelte';
  import TextArea from '$presentation/components/TextArea.svelte';
  import TextField from '$presentation/components/TextField.svelte';

  let text = $state('Hades');
  let number = $state<number | null>(12.5);
  let notes = $state('');
  let checked = $state(false);
  let confirmOpen = $state(false);
  let confirmed = $state(0);
</script>

<TextField label="Title" bind:value={text} />
<output data-testid="text">{text}</output>
<NumberField label="Main" bind:value={number} unit="h" />
<output data-testid="number">{number === null ? 'null' : number}</output>
<TextArea label="Notes" bind:value={notes} />
<output data-testid="notes">{notes}</output>
<Checkbox label="Replace" bind:checked />
<output data-testid="checked">{checked}</output>
<button type="button" onclick={() => (confirmOpen = true)}>Ask</button>
<ConfirmDialog
  bind:open={confirmOpen}
  title="Delete this game?"
  message="It cannot be undone."
  confirmLabel="Delete"
  danger
  onconfirm={() => confirmed++}
/>
<output data-testid="confirm">{confirmOpen ? 'open' : 'closed'} {confirmed}</output>
