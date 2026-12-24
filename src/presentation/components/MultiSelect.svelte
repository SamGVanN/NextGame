<!--
  MultiSelect
  A labelled list with several choices. Closed, it shows the selected labels; open, its panel
  floats over the page like a native drop-down, without moving the fields around it, and a
  search field narrows the choices. A click outside, Escape, a scroll or a resize closes it.
  `values` is bindable and keeps the order of the options.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { t } from '$presentation/i18n/locale';

  /**
   * A choice of the list
   * @interface
   */
  interface Option {
    value: string;
    label: string;
  }

  interface Props {
    label: string;
    options: readonly Option[];
    values: readonly string[];
    disabled?: boolean;
    onchange?: (values: string[]) => void;
  }

  let { label, options, values = $bindable(), disabled = false, onchange }: Props = $props();

  /** Room the panel needs below the field before it opens above it instead, in pixels */
  const PANEL_ROOM = 300;
  /** Gap between the field and its panel, in pixels */
  const GAP = 4;

  const id = $props.id();
  const panelId = `${id}-panel`;

  let open = $state(false);
  let query = $state('');
  let root: HTMLElement | undefined = $state();
  let trigger: HTMLButtonElement | undefined = $state();
  let search: HTMLInputElement | undefined = $state();
  let panelStyle = $state('');

  const selectedLabels = $derived(
    options.filter((option) => values.includes(option.value)).map((option) => option.label),
  );
  const summary = $derived(selectedLabels.length === 0 ? t.common.noSelection : selectedLabels.join(', '));
  const shown = $derived(
    query.trim() === '' ? options : options.filter((option) => normalized(option.label).includes(normalized(query.trim()))),
  );

  /**
   * Lower case without accents, so that "rp" finds "RPG" and "e" finds "é"
   */
  function normalized(text: string): string {
    return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr');
  }

  function toggle(value: string, checked: boolean): void {
    const next = options
      .map((option) => option.value)
      .filter((candidate) => (candidate === value ? checked : values.includes(candidate)));
    values = next;
    onchange?.(next);
  }

  /**
   * Places the panel against the window, under the field or above it when the room is short:
   * fixed, it is not cut off by a scrolling container such as the game sheet
   */
  function place(): void {
    if (trigger === undefined) return;
    const box = trigger.getBoundingClientRect();
    const below = window.innerHeight - box.bottom;
    const vertical =
      below < PANEL_ROOM && box.top > below
        ? `bottom: ${window.innerHeight - box.top + GAP}px; max-height: ${Math.max(box.top - 2 * GAP, 0)}px;`
        : `top: ${box.bottom + GAP}px; max-height: ${Math.max(below - 2 * GAP, 0)}px;`;
    panelStyle = `left: ${box.left}px; width: ${box.width}px; ${vertical}`;
  }

  async function show(): Promise<void> {
    place();
    open = true;
    await tick();
    search?.focus();
  }

  function hide(refocus = false): void {
    open = false;
    query = '';
    if (refocus) trigger?.focus();
  }

  function isInside(target: EventTarget | null): boolean {
    return target instanceof Node && root !== undefined && root.contains(target);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape') return;
    // Escape closes the list only, not the window it sits in
    event.preventDefault();
    event.stopPropagation();
    hide(true);
  }

  function handleSearchKeydown(event: KeyboardEvent): void {
    // Enter would submit the form around the list
    if (event.key === 'Enter') event.preventDefault();
  }

  function handleFocusout(event: FocusEvent): void {
    if (open && event.relatedTarget !== null && !isInside(event.relatedTarget)) hide();
  }

  $effect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent): void => {
      if (!isInside(event.target)) hide();
    };
    const closeOnScroll = (event: Event): void => {
      // Scrolling the choices themselves keeps the list open
      if (!isInside(event.target)) hide();
    };
    const closeOnResize = (): void => hide();
    window.addEventListener('pointerdown', closeOutside, true);
    window.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('resize', closeOnResize);
    return () => {
      window.removeEventListener('pointerdown', closeOutside, true);
      window.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('resize', closeOnResize);
    };
  });

  $effect(() => {
    if (disabled) hide();
  });
</script>

<fieldset class="flex min-w-0 flex-col gap-1" {disabled}>
  <legend class="mb-1 text-sm font-medium text-ink-muted">{label}</legend>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={root} class="relative" onkeydown={handleKeydown} onfocusout={handleFocusout}>
    <button
      bind:this={trigger}
      type="button"
      {disabled}
      aria-haspopup="true"
      aria-expanded={open}
      aria-controls={panelId}
      title={selectedLabels.length > 0 ? summary : undefined}
      onclick={() => (open ? hide() : show())}
      class="flex w-full items-center gap-2 rounded-card border border-line bg-panel px-2 py-1.5 text-left text-sm text-ink disabled:opacity-50"
    >
      <span class={['min-w-0 flex-1 truncate', selectedLabels.length === 0 && 'text-ink-muted']}>{summary}</span>
      <span aria-hidden="true" class="text-xs text-ink-muted">▾</span>
    </button>
    {#if open}
      <div
        id={panelId}
        style={panelStyle}
        class="fixed z-50 flex min-h-24 flex-col rounded-card border border-line bg-panel text-sm shadow-panel"
      >
        <input
          bind:this={search}
          bind:value={query}
          type="search"
          aria-label={t.common.searchChoices(label)}
          placeholder={t.common.searchPlaceholder}
          onkeydown={handleSearchKeydown}
          class="m-1.5 rounded-card border border-line bg-panel px-2 py-1 text-sm text-ink"
        />
        {#if shown.length === 0}
          <p class="px-2 pb-2 text-ink-muted">{t.common.noMatch}</p>
        {:else}
          <ul class="max-h-60 min-h-0 overflow-y-auto border-t border-line px-2 py-1">
            {#each shown as option (option.value)}
              <li>
                <label class="flex items-center gap-2 py-0.5">
                  <input
                    type="checkbox"
                    checked={values.includes(option.value)}
                    onchange={(event) => toggle(option.value, event.currentTarget.checked)}
                  />
                  {option.label}
                </label>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  </div>
</fieldset>
