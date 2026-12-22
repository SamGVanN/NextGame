<!--
  Toast
  One notification. An error says what to do and keeps its original message on demand; a
  notice leads to a page of the application, and goes away once followed.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';
  import type { Toast } from '$presentation/stores/notifications.svelte';

  let { toast, ondismiss }: { toast: Toast; ondismiss: (id: number) => void } = $props();

  const TONES = {
    error: 'border-danger/40 bg-danger-soft',
    success: 'border-success/40 bg-success-soft',
    info: 'border-line bg-panel',
  } as const;
</script>

<div
  role={toast.tone === 'error' ? 'alert' : 'status'}
  data-tone={toast.tone}
  class={['flex w-96 max-w-full gap-3 rounded-card border p-3 text-sm text-ink shadow-panel', TONES[toast.tone]]}
>
  <div class="min-w-0 flex-1">
    <p class={['font-medium', toast.tone === 'error' && 'text-danger']}>{toast.message}</p>
    {#if toast.action !== ''}
      <p class="mt-1">{toast.action}</p>
    {/if}
    {#if toast.link !== null}
      <a class="mt-1 inline-block font-medium text-accent underline hover:text-accent-strong" href={toast.link.href} onclick={() => ondismiss(toast.id)}>
        {toast.link.label}
      </a>
    {/if}
    {#if toast.detail !== ''}
      <details class="mt-1 text-ink-muted">
        <summary class="cursor-pointer">{t.common.details}</summary>
        <pre class="mt-1 font-mono text-xs break-words whitespace-pre-wrap">{toast.detail}</pre>
      </details>
    {/if}
  </div>
  <button
    type="button"
    class="self-start rounded-card px-1.5 text-ink-muted hover:bg-surface hover:text-ink"
    aria-label={t.common.dismiss}
    onclick={() => ondismiss(toast.id)}
  >
    ✕
  </button>
</div>
