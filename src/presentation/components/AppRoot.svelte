<!--
  AppRoot
  Starts the application and shows either the loading, the reason it cannot start with what to
  do, or the application itself. The start function is given by the layout (composition root), so
  that tests can pass their own.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { t } from '$presentation/i18n/locale';
  import type { StartedApplication } from '$presentation/stores/appState.svelte';
  import AppShell from './AppShell.svelte';
  import ErrorMessage from './ErrorMessage.svelte';

  interface Props {
    /** Opens the database and builds the use cases; rejects if it cannot */
    start: () => Promise<StartedApplication>;
    /** False in a plain browser, where the Tauri plugins do not exist */
    isDesktop: boolean;
    currentPath: string;
    children: Snippet;
  }

  let { start, isDesktop, currentPath, children }: Props = $props();

  type Startup =
    | { state: 'loading' }
    | { state: 'outside' }
    | { state: 'failed'; detail: string }
    | { state: 'ready'; app: StartedApplication };

  let startup = $state<Startup>({ state: 'loading' });

  onMount(() => {
    if (!isDesktop) {
      startup = { state: 'outside' };
      return;
    }
    // The start logs its own failure; it is shown here, never swallowed
    start().then(
      (app) => (startup = { state: 'ready', app }),
      (error: unknown) => (startup = { state: 'failed', detail: error instanceof Error ? error.message : String(error) })
    );
  });
</script>

{#if startup.state === 'ready'}
  <AppShell app={startup.app} {currentPath}>{@render children()}</AppShell>
{:else}
  <div class="mx-auto mt-24 max-w-xl px-6">
    <h1 class="mb-4 text-2xl font-bold text-accent">{t.app.name}</h1>
    {#if startup.state === 'loading'}
      <p role="status" class="text-ink-muted">{t.app.loading}</p>
    {:else if startup.state === 'outside'}
      <ErrorMessage message={t.app.outsideDesktop.message} action={t.app.outsideDesktop.action} />
    {:else}
      <ErrorMessage message={t.app.startupFailed.message} action={t.app.startupFailed.action} detail={startup.detail} />
    {/if}
  </div>
{/if}
