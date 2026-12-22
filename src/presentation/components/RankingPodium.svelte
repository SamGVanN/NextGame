<!--
  RankingPodium
  The top 3 of the ranking view, above the filters: the first in the middle and higher, the second
  on the left, the third on the right. The three places are always there, a place no game takes
  says N/A, so that the first stays in the middle. It follows the filters, which keep the
  ranking order, and says so under it; not the sort of the table, which replaces that order
  (ranking-rules.md, "Tri d'affichage"). A click on a game opens its sheet.
-->
<script lang="ts">
  import type { RankedGame } from '../../domain/types/RankedGame';
  import type { Game } from '../../domain/entities/Game';
  import { thumbnailUrl } from '$presentation/format/images';
  import { metascoreTone } from '$presentation/format/metascore';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Badge from './Badge.svelte';
  import GameCover from './GameCover.svelte';
  import MissingMarks from './MissingMarks.svelte';

  interface Props {
    /** The ranked games of the view, in ranking order: the first three are shown */
    rows: readonly RankedGame[];
    /** Filters are active: each game also gives its position in the whole ranking */
    filtered: boolean;
    onopen: (game: Game) => void;
  }

  let { rows, filtered, onopen }: Props = $props();

  const { referenceLists } = getAppState();

  /** Per place: where it stands (second on the left), the height and colour of its step */
  const STEPS = [
    { order: 'order-2', height: 'h-16', colour: 'bg-gold' },
    { order: 'order-1', height: 'h-11', colour: 'bg-silver' },
    { order: 'order-3', height: 'h-7', colour: 'bg-bronze' },
  ] as const;

  /** The game of each place, or null when the view has fewer than three games */
  const places = $derived(STEPS.map((_, index) => rows[index] ?? null));
</script>

<section aria-label={t.ranking.podium.label} class="mb-5">
  <ol class="flex items-end justify-center gap-4">
    {#each places as row, index (index)}
      {@const step = STEPS[index]!}
      {@const place = t.ranking.podium.places[index]!}
      <li class={['flex w-56 min-w-0 flex-col', step.order]}>
        {#if row === null}
          <div
            class="flex h-52 flex-col items-center justify-center gap-1.5 rounded-t-card border border-b-0 border-dashed border-line p-3 text-sm text-ink-muted"
          >
            {t.ranking.podium.vacant}
          </div>
        {:else}
          <button
            type="button"
            aria-label={t.ranking.podium.open(place, row.game.title)}
            onclick={() => onopen(row.game)}
            class="flex cursor-pointer flex-col items-center gap-1.5 rounded-t-card border border-b-0 border-line bg-panel p-3 text-center shadow-panel hover:border-accent"
          >
            <GameCover url={thumbnailUrl(row.game)} title={row.game.title} class="h-32 w-24" />
            <span class="w-full truncate font-semibold">{row.game.title}</span>
            <span class="flex flex-wrap items-center justify-center gap-1.5 text-xs text-ink-muted">
              {#if row.game.platformId !== null}
                <span>{referenceLists.label('platforms', row.game.platformId) ?? t.common.notSet}</span>
              {/if}
              <MissingMarks game={row.game} />
              {#if row.game.metascore !== null}
                <Badge tone={metascoreTone(row.game.metascore)}>{row.game.metascore}</Badge>
              {/if}
            </span>
            {#if filtered}
              <span data-testid="overall" class="text-xs text-accent-strong">{t.ranking.podium.overall(row.position)}</span>
            {/if}
          </button>
        {/if}
        <div class={['flex items-center justify-center rounded-b-card text-lg font-bold text-white', step.height, step.colour]}>
          {place}
        </div>
      </li>
    {/each}
  </ol>
  {#if filtered}
    <p class="mt-2 text-center text-xs text-ink-muted">{t.ranking.podium.filtered}</p>
  {/if}
</section>
