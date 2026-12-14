<!--
  GotItMenu
  The « Got it » button of a wish-list card: it opens a menu of the active sources, then « No
  source yet ». A choice moves the game to the owned games with this source; Escape or a click
  elsewhere closes the menu and changes nothing.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import type { Option } from '$presentation/forms/options';
  import { t } from '$presentation/i18n/locale';
  import Button from './Button.svelte';

  interface Props {
    /** The title of the game, for the labels */
    title: string;
    /** The active sources, in display order */
    sources: readonly Option[];
    /** Called with the chosen source, or null for « No source yet » */
    onchoose: (sourceId: string | null) => void;
  }

  let { title, sources, onchoose }: Props = $props();

  const menuId = $props.id();
  let open = $state(false);
  let container = $state<HTMLDivElement>();

  /** The items of the open menu, in order */
  function items(): HTMLButtonElement[] {
    return [...(container?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
  }

  async function show(): Promise<void> {
    open = true;
    await tick();
    items()[0]?.focus();
  }

  /** Closes the menu; the focus goes back to the button when the user left it with the keyboard */
  function close(refocus: boolean): void {
    open = false;
    if (refocus) container?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus();
  }

  function choose(sourceId: string | null): void {
    close(false);
    onchoose(sourceId);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const all = items();
    const current = all.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    all[(current + step + all.length) % all.length]?.focus();
  }

  function onWindowClick(event: MouseEvent): void {
    if (open && !(event.target instanceof Node && container?.contains(event.target))) close(false);
  }
</script>

<svelte:window onclick={onWindowClick} />

<!-- svelte-ignore a11y_no_static_element_interactions: the keys are those of the menu inside -->
<div bind:this={container} class="relative shrink-0" {onkeydown}>
  <Button
    aria-label={t.lists.gotItAction(title)}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={open ? menuId : undefined}
    onclick={() => (open ? close(false) : void show())}
  >
    {t.lists.gotIt}
  </Button>
  {#if open}
    <div
      id={menuId}
      role="menu"
      aria-label={t.lists.gotItMenu(title)}
      class="absolute right-0 z-20 mt-1 flex min-w-44 flex-col rounded-card border border-line bg-panel py-1 shadow-panel"
    >
      {#each sources as source (source.value)}
        <button
          type="button"
          role="menuitem"
          class="px-3 py-1.5 text-left text-sm hover:bg-surface focus:bg-surface focus:outline-none"
          onclick={() => choose(source.value)}
        >
          {source.label}
        </button>
      {/each}
      <button
        type="button"
        role="menuitem"
        class="border-t border-line px-3 py-1.5 text-left text-sm text-ink-muted hover:bg-surface focus:bg-surface focus:outline-none"
        onclick={() => choose(null)}
      >
        {t.lists.noSourceYet}
      </button>
    </div>
  {/if}
</div>
