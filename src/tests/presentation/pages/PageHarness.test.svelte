<!--
  Test-only component for the page specs: the application shell (stores, context, first read,
  toasts) around one or more pages, as the routes give them
-->
<script lang="ts">
  import type { Component } from 'svelte';
  import AppShell from '$presentation/components/AppShell.svelte';
  import type { StartedApplication } from '$presentation/stores/appState.svelte';

  let { app, pages }: { app: StartedApplication; pages: Component[] } = $props();
</script>

<AppShell {app} currentPath="/">
  {#each pages as Page, index (index)}
    <div data-testid="page-{index}"><Page /></div>
  {/each}
</AppShell>
