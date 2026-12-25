<!--
  MetascoreTile
  The Metascore of a game, large and coloured as Metacritic shows it, beside its title in the
  sheet. It opens in the browser the Metacritic search for the title, where the reviews behind the
  score are; a failure is shown in a toast. Without a title there is nothing to search: the tile
  is not a link. A value out of range, typed but not saved yet, shows as no score.
-->
<script lang="ts">
  import { MAX_METASCORE, MIN_METASCORE } from '../../domain/constants';
  import { metascoreTone } from '$presentation/format/metascore';
  import { t } from '$presentation/i18n/locale';
  import { metacriticSearchUrl } from '$presentation/links';
  import { getAppState } from '$presentation/stores/appState.svelte';

  interface Props {
    /** The Metascore as typed in the sheet */
    score: number | null;
    /** The title as typed in the sheet */
    title: string;
  }

  let { score, title }: Props = $props();

  const { links, notifications } = getAppState();

  const TONES = {
    success: 'bg-success text-white',
    warning: 'bg-warning text-white',
    danger: 'bg-danger text-white',
  } as const;

  const shown = $derived(
    score !== null && Number.isInteger(score) && score >= MIN_METASCORE && score <= MAX_METASCORE ? score : null
  );
  const toneName = $derived(shown === null ? 'none' : metascoreTone(shown));
  const tone = $derived(toneName === 'none' ? 'border border-line bg-surface text-ink-muted' : TONES[toneName]);
  const href = $derived(title.trim() === '' ? null : metacriticSearchUrl(title));
  const label = $derived(shown === null ? t.gameSheet.metascore.none : t.gameSheet.metascore.value(shown));
  const TILE = 'flex h-14 w-14 items-center justify-center rounded-lg text-2xl font-bold tabular-nums shadow-sm';

  function open(event: MouseEvent): void {
    // The window does not open links: the browser does, through the opener
    event.preventDefault();
    if (href !== null) void notifications.attempt(() => links.open(href));
  }
</script>

<div class="flex shrink-0 flex-col items-center gap-1">
  {#if href !== null}
    <a
      {href}
      onclick={open}
      data-testid="metascore-tile"
      data-tone={toneName}
      aria-label={t.gameSheet.metascore.search(label)}
      title={t.gameSheet.metascore.search(label)}
      class={[TILE, tone, 'hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent']}
    >
      {shown ?? t.common.notSet}
    </a>
  {:else}
    <div data-testid="metascore-tile" data-tone={toneName} role="img" aria-label={label} class={[TILE, tone]}>{shown ?? t.common.notSet}</div>
  {/if}
  <span aria-hidden="true" class="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">{t.fields.metascore}</span>
</div>
