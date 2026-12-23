<!--
  GameCard
  A game in a list: cover (or banner), title, platform, status, Metascore and Main + Extra
  duration, and a mark for a platform or a source still to fill in. A click opens its sheet. A
  wish-list card can also have "Got it", which moves the game to the owned games with its source.
  A card that can be dragged to another rank shows a grip on its left, and its rank can be typed:
  a click on the number opens a field for the new rank.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import type { PlayStatus } from '../../domain/value-objects/PlayStatus';
  import { formatDuration } from '$presentation/format/duration';
  import { thumbnailUrl } from '$presentation/format/images';
  import { metascoreTone } from '$presentation/format/metascore';
  import { referenceOptions } from '$presentation/forms/options';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Badge from './Badge.svelte';
  import GameCover from './GameCover.svelte';
  import GotItMenu from './GotItMenu.svelte';
  import MissingMarks from './MissingMarks.svelte';
  import RankEditor from './RankEditor.svelte';

  interface Props {
    game: Game;
    onopen: (game: Game) => void;
    /**
     * Given only on the wish list: "Got it" moves the game to the owned games, with the source
     * chosen in its menu, or none
     */
    onowned?: ((game: Game, sourceId: string | null) => void) | undefined;
    /** The card can be dragged to another rank: it shows a grip */
    movable?: boolean;
    /** Number of ranked games in its list: the last rank that can be typed */
    count?: number;
    /**
     * Given with movable: a new rank was typed on the card
     * @param newRank Its new rank, from 1
     */
    onrank?: ((newRank: number) => void) | undefined;
  }

  let { game, onopen, onowned, movable = false, count = 0, onrank }: Props = $props();

  /** The rank to type a new one, out of the button that opens the sheet; null to only show it */
  const editableRank = $derived(movable && onrank !== undefined ? game.manualRank : null);

  const { referenceLists } = getAppState();

  const STATUS_TONES: Record<PlayStatus, 'neutral' | 'accent' | 'success' | 'danger'> = {
    todo: 'neutral',
    started: 'accent',
    playing: 'accent',
    later: 'neutral',
    finished: 'success',
    abandoned: 'danger',
  };

  // The label of an archived platform still shows on the games that use it; no platform is a mark
  const platform = $derived(
    game.platformId === null ? null : (referenceLists.label('platforms', game.platformId) ?? t.common.notSet)
  );
  // « Got it » offers the active sources only: an archived one is no longer offered
  const sourceOptions = $derived(onowned === undefined ? [] : referenceOptions(referenceLists.choices('sources'), t));
</script>

<div
  class={[
    'group flex w-full items-center gap-2 rounded-card border border-line bg-panel pr-2 shadow-panel hover:border-accent',
    movable && 'pl-1',
  ]}
>
  {#if movable}
    <span
      data-testid="grip"
      aria-hidden="true"
      class="flex cursor-grab items-center self-stretch px-1 text-ink-muted opacity-40 group-hover:opacity-100 active:cursor-grabbing"
    >
      <svg viewBox="0 0 8 14" class="h-3.5 w-2" fill="currentColor">
        <circle cx="2" cy="2" r="1.2" /><circle cx="6" cy="2" r="1.2" />
        <circle cx="2" cy="7" r="1.2" /><circle cx="6" cy="7" r="1.2" />
        <circle cx="2" cy="12" r="1.2" /><circle cx="6" cy="12" r="1.2" />
      </svg>
    </span>
  {/if}
  {#if editableRank !== null && onrank !== undefined}
    <RankEditor title={game.title} rank={editableRank} {count} {onrank} />
  {/if}
  <button
    type="button"
    aria-label={t.lists.open(game.title)}
    onclick={() => onopen(game)}
    class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-card p-2 text-left"
  >
    {#if game.manualRank !== null && editableRank === null}
      <span data-testid="rank" class="w-6 shrink-0 text-center text-sm font-semibold text-ink-muted">{game.manualRank}</span>
    {/if}
    <GameCover url={thumbnailUrl(game)} title={game.title} />
    <span class="flex min-w-0 flex-1 flex-col gap-1">
      <span class="truncate font-medium">{game.title}</span>
      <span class="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
        {#if platform !== null}
          <span>{platform}</span>
        {/if}
        <MissingMarks {game} />
        <Badge tone={STATUS_TONES[game.status]}>{t.playStatus[game.status]}</Badge>
        {#if game.metascore !== null}
          <Badge tone={metascoreTone(game.metascore)}>{game.metascore}</Badge>
        {/if}
        <span title={t.fields.hltbMainExtra}>{formatDuration(game.hltbMainExtra, t)}</span>
      </span>
    </span>
  </button>
  {#if onowned !== undefined}
    <GotItMenu title={game.title} sources={sourceOptions} onchoose={(sourceId) => onowned(game, sourceId)} />
  {/if}
</div>
