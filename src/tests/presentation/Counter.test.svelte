<!-- Test-only component for tooling.spec.ts -->
<script lang="ts">
  let { start }: { start: number } = $props();
  let clicks = $state(0);
</script>

<button type="button" onclick={() => (clicks += 1)}>Count: {start + clicks}</button>
