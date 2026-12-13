<!--
  Modal
  A modal window on the native <dialog>: focus kept inside, Escape closes it.
  `open` is bindable; closing by Escape or by the close button sets it back to false.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '$presentation/i18n/locale';

  interface Props {
    open: boolean;
    title: string;
    /** Called once the window is closed, whatever closed it */
    onclose?: () => void;
    children: Snippet;
    /** Buttons at the bottom of the window */
    footer?: Snippet;
  }

  let { open = $bindable(), title, onclose, children, footer }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  const titleId = $props.id();

  $effect(() => {
    if (dialog === undefined) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });

  function handleClose(): void {
    open = false;
    onclose?.();
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby={titleId}
  onclose={handleClose}
  class="m-auto w-full max-w-lg rounded-card border border-line bg-panel p-0 text-ink shadow-panel backdrop:bg-ink/40"
>
  {#if open}
    <header class="flex items-center justify-between border-b border-line px-5 py-3">
      <h2 id={titleId} class="text-base font-semibold">{title}</h2>
      <button
        type="button"
        class="rounded-card px-2 py-1 text-ink-muted hover:bg-surface hover:text-ink"
        aria-label={t.common.close}
        onclick={() => dialog?.close()}
      >
        ✕
      </button>
    </header>
    <div class="px-5 py-4">
      {@render children()}
    </div>
    {#if footer}
      <footer class="flex justify-end gap-2 border-t border-line px-5 py-3">
        {@render footer()}
      </footer>
    {/if}
  {/if}
</dialog>
