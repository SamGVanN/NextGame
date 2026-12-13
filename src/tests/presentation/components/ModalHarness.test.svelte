<!-- Test-only component for Modal.spec.ts: binds `open` and shows it -->
<script lang="ts">
  import Modal from '$presentation/components/Modal.svelte';

  let open = $state(false);
</script>

<button type="button" onclick={() => (open = true)}>Open</button>
<output data-testid="state">{open ? 'open' : 'closed'}</output>
<Modal bind:open title="Game">Content</Modal>
