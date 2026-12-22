<!--
  Banner
  Says that a view is not in its usual state (sorted, searched, being filled…) and offers the way
  back on its right. Announced to screen readers when it appears or changes.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** What is going on: a first line, then details if any */
    children: Snippet;
    /** The buttons, on the right */
    actions?: Snippet;
  }

  let { children, actions }: Props = $props();
</script>

<div
  role="status"
  class="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-card border border-accent/30 bg-accent-soft px-4 py-2.5"
>
  <div class="flex min-w-0 flex-col gap-0.5 text-sm">{@render children()}</div>
  {#if actions}
    <div class="flex flex-wrap items-center gap-2">{@render actions()}</div>
  {/if}
</div>
