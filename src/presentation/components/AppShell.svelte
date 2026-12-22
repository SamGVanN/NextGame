<!--
  AppShell
  The frame of the started application: builds the stores, gives them to the pages through the
  context, loads the library, looks for a newer version if the user asked for it, and hosts the
  navigation and the toasts.
-->
<script lang="ts">
  import { onMount, untrack, type Snippet } from 'svelte';
  import { t } from '$presentation/i18n/locale';
  import { createAppState, setAppState, type StartedApplication } from '$presentation/stores/appState.svelte';
  import NavBar from './NavBar.svelte';
  import ToastHost from './ToastHost.svelte';

  interface Props {
    app: StartedApplication;
    currentPath: string;
    children: Snippet;
  }

  let { app, currentPath, children }: Props = $props();

  // Built once: the application does not change while the window is open
  const state = untrack(() => createAppState(app, t));
  setAppState(state);

  onMount(() => {
    // Failures are shown as toasts by the stores
    void state.referenceLists.refresh();
    void state.games.refresh();
    // In the background: the library does not wait for it
    void state.updates.checkOnStart();
  });
</script>

<div class="flex min-h-screen flex-col">
  <NavBar {currentPath} />
  <main class="flex-1 px-6 py-5">
    {@render children()}
  </main>
</div>
<ToastHost notifications={state.notifications} />
