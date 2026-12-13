<!-- Test-only component for AppRoot.spec.ts: the root of the application around a test page -->
<script lang="ts">
  import AppRoot from '$presentation/components/AppRoot.svelte';
  import type { StartedApplication } from '$presentation/stores/appState.svelte';
  import ActionProbe from './ActionProbe.test.svelte';

  interface Props {
    start: () => Promise<StartedApplication>;
    isDesktop: boolean;
    gameId: string;
  }

  let { start, isDesktop, gameId }: Props = $props();
</script>

<AppRoot {start} {isDesktop} currentPath="/ranking">
  <ActionProbe {gameId} />
</AppRoot>
