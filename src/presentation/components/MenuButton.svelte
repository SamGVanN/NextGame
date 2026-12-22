<!--
  MenuButton
  A button that opens a menu of choices. The arrow keys move between them, Escape closes the menu
  and gives the focus back to the button, a click elsewhere closes it; closing changes nothing.
  A choice can be a link to another page, or be greyed out for a while.
-->
<script lang="ts" generics="Value">
  import { tick } from 'svelte';
  import Button from './Button.svelte';

  /** One choice of the menu */
  interface MenuItem {
    value: Value;
    label: string;
    /** Drawn apart from the choices above it, in a quieter tone: « none » kinds of choices */
    separated?: boolean;
    /** A link to another page instead of a choice: following it closes the menu */
    href?: string;
    /** Greyed out: cannot be chosen for now, and the arrow keys skip it */
    disabled?: boolean;
  }

  interface Props {
    /** Text of the button */
    label: string;
    /** A sign before the text, not read by screen readers */
    icon?: string;
    /** Shows ▾ after the text: the button opens a menu */
    caret?: boolean;
    /** Name of the button for a screen reader, when its text is not enough */
    buttonLabel?: string;
    /** Name of the menu for a screen reader */
    menuLabel: string;
    items: readonly MenuItem[];
    onchoose: (value: Value) => void;
    variant?: 'primary' | 'secondary';
    disabled?: boolean;
  }

  let {
    label,
    icon,
    caret = false,
    buttonLabel,
    menuLabel,
    items,
    onchoose,
    variant = 'secondary',
    disabled = false,
  }: Props = $props();

  const menuId = $props.id();
  let open = $state(false);
  let container = $state<HTMLDivElement>();

  /** The items of the open menu that can be chosen, in order */
  function menuItems(): HTMLElement[] {
    return [...(container?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
  }

  async function show(): Promise<void> {
    open = true;
    await tick();
    menuItems()[0]?.focus();
  }

  /** Closes the menu; the focus goes back to the button when the user left it with the keyboard */
  function close(refocus: boolean): void {
    open = false;
    if (refocus) container?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus();
  }

  function choose(value: Value): void {
    close(false);
    onchoose(value);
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
    const all = menuItems();
    const current = all.findIndex((item) => item === document.activeElement);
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
    {variant}
    {disabled}
    aria-label={buttonLabel}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={open ? menuId : undefined}
    onclick={() => (open ? close(false) : void show())}
  >
    {#if icon !== undefined}<span aria-hidden="true">{icon}</span>{/if}{label}{#if caret}<span
        aria-hidden="true"
        class="text-xs">▾</span
      >{/if}
  </Button>
  {#if open}
    <div
      id={menuId}
      role="menu"
      aria-label={menuLabel}
      class="absolute right-0 z-20 mt-1 flex min-w-44 flex-col rounded-card border border-line bg-panel py-1 shadow-panel"
    >
      {#each items as item, index (index)}
        {@const classes = [
          'px-3 py-1.5 text-left text-sm hover:bg-surface focus:bg-surface focus:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent',
          item.separated && 'border-t border-line text-ink-muted',
        ]}
        {#if item.href !== undefined}
          <a role="menuitem" href={item.href} class={classes} onclick={() => close(false)}>{item.label}</a>
        {:else}
          <button type="button" role="menuitem" disabled={item.disabled} class={classes} onclick={() => choose(item.value)}>
            {item.label}
          </button>
        {/if}
      {/each}
    </div>
  {/if}
</div>
