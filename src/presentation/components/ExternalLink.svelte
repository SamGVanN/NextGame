<!--
  ExternalLink
  A link to a page outside the application, opened in the browser. The address must be one of
  links.ts, allowed to the opener plugin; a failure is shown in a toast.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getAppState } from '$presentation/stores/appState.svelte';

  let { href, children }: { href: string; children: Snippet } = $props();

  const { links, notifications } = getAppState();

  function open(event: MouseEvent): void {
    // The window does not open links: the browser does, through the opener
    event.preventDefault();
    void notifications.attempt(() => links.open(href));
  }
</script>

<a {href} onclick={open} class="font-medium text-accent underline hover:text-accent-strong">{@render children()}</a>
