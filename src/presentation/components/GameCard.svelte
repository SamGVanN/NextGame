<!--
  GameCard
  A game in a list: cover, title, platform, status, Metascore and Main + Extra duration. A click
  opens its sheet.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import type { PlayStatus } from '../../domain/value-objects/PlayStatus';
  import { formatDuration } from '$presentation/format/duration';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Badge from './Badge.svelte';
  import GameCover from './GameCover.svelte';

  interface Props {
    game: Game;
    onopen: (game: Game) => void;
  }

  let { game, onopen }: Props = $props();

  const { referenceLists } = getAppState();

  const STATUS_TONES: Record<PlayStatus, 'neutral' | 'accent' | 'success' | 'danger'> = {
    todo: 'neutral',
    started: 'accent',
    playing: 'accent',
    later: 'neutral',
    finished: 'success',
    abandoned: 'danger',
  };

  /** Colours of Metacritic: green from 75, yellow from 50 */
  function metascoreTone(score: number): 'success' | 'warning' | 'danger' {
    if (score >= 75) return 'success';
    return score >= 50 ? 'warning' : 'danger';
  }

  // The label of an archived platform still shows on the games that use it
  const platform = $derived(referenceLists.label('platforms', game.platformId) ?? t.common.notSet);
</script>

<button
  type="button"
  aria-label={t.lists.open(game.title)}
  onclick={() => onopen(game)}
  class="flex w-full cursor-pointer items-center gap-3 rounded-card border border-line bg-panel p-2 text-left shadow-panel hover:border-accent"
>
  {#if game.manualRank !== null}
    <span data-testid="rank" class="w-6 shrink-0 text-center text-sm font-semibold text-ink-muted">{game.manualRank}</span>
  {/if}
  <GameCover url={game.coverUrl} title={game.title} />
  <span class="flex min-w-0 flex-1 flex-col gap-1">
    <span class="truncate font-medium">{game.title}</span>
    <span class="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
      <span>{platform}</span>
      <Badge tone={STATUS_TONES[game.status]}>{t.playStatus[game.status]}</Badge>
      {#if game.metascore !== null}
        <Badge tone={metascoreTone(game.metascore)}>{game.metascore}</Badge>
      {/if}
      <span title={t.fields.hltbMainExtra}>{formatDuration(game.hltbMainExtra, t)}</span>
    </span>
  </span>
</button>
