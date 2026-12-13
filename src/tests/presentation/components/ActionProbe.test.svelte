<!--
  Test-only page for AppRoot.spec.ts: reads the shared state like a real page, and runs use cases
  through the stores.
-->
<script lang="ts">
  import { getAppState } from '$presentation/stores/appState.svelte';

  let { gameId }: { gameId: string } = $props();

  const { games, referenceLists } = getAppState();
</script>

<p data-testid="owned">{games.lists?.owned.ranked.map((game) => game.title).join(',') ?? 'loading'}</p>
<p data-testid="platforms">{referenceLists.entries.platforms.length}</p>
<button type="button" onclick={() => games.moveGame({ gameId, newRank: 1 })}>Move first</button>
<button type="button" onclick={() => games.moveGame({ gameId, newRank: 0 })}>Move to rank 0</button>
