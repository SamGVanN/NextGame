<!--
  ErrorMessage
  An error shown in the page: what happened, what to do, and the original message on demand.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '$presentation/i18n/locale';

  interface Props {
    message: string;
    action: string;
    /** Original message of the error, folded */
    detail?: string;
    /** Buttons below the message, such as "Try again" */
    children?: Snippet;
  }

  let { message, action, detail = '', children }: Props = $props();
</script>

<div role="alert" class="rounded-card border border-danger/30 bg-danger-soft p-4 text-ink">
  <p class="font-semibold text-danger">{message}</p>
  <p class="mt-1 text-sm">{action}</p>
  {#if detail !== ''}
    <details class="mt-2 text-sm text-ink-muted">
      <summary class="cursor-pointer">{t.common.details}</summary>
      <pre class="mt-1 font-mono text-xs break-words whitespace-pre-wrap">{detail}</pre>
    </details>
  {/if}
  {#if children}
    <div class="mt-3 flex gap-2">{@render children()}</div>
  {/if}
</div>
