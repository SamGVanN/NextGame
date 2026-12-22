<!--
  RankingTable
  The ranked games of the view: # (the place of the row as shown, filtered and sorted), title,
  owned, rank (the position in the whole ranking), Metascore, Main and Main + Extra. Finished and
  abandoned games, when shown, come in a table of their own, without # nor rank.
  A click on a column header sorts by that column (sortRanking): a display sort, the ranks do not
  change. A click on the rank header goes back to the ranking order.
-->
<script lang="ts">
  import type { RankingSort, SortKey } from '../../application/dto/rankingSort.dto';
  import type { FilteredRankedGame } from '../../application/services/filterGames.service';
  import type { Game } from '../../domain/entities/Game';
  import { formatDuration } from '$presentation/format/duration';
  import { t } from '$presentation/i18n/locale';

  interface Props {
    /** Ranked games, or finished ones for the separate section, in the order to show */
    rows: readonly FilteredRankedGame[] | readonly Game[];
    /** The name of the table */
    label: string;
    /** The column the rows are sorted by */
    sort: RankingSort;
    /** A click on a column header */
    onsort: (key: SortKey) => void;
    onopen: (game: Game) => void;
  }

  let { rows, label, sort, onsort, onopen }: Props = $props();

  /** The game of a row, ranked or not */
  function gameOf(row: FilteredRankedGame | Game): Game {
    return 'game' in row ? row.game : row;
  }

  /** The position of a row in the whole ranking; a finished game has none */
  function rankOf(row: FilteredRankedGame | Game): number | null {
    return 'game' in row ? row.position : null;
  }

  /** The aria-sort of a column: only the sorted one has it */
  function ariaSort(key: SortKey): 'ascending' | 'descending' | undefined {
    if (sort.key !== key) return undefined;
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  const ranked = $derived(rows.length > 0 && 'game' in rows[0]!);
</script>

{#snippet header(key: SortKey, text: string, width: string)}
  <th scope="col" class={['py-2 pr-2 font-medium', width]} aria-sort={ariaSort(key)}>
    <button
      type="button"
      onclick={() => onsort(key)}
      class={['group inline-flex cursor-pointer items-center gap-1 hover:text-ink', sort.key === key && 'text-ink']}
    >
      {text}
      <span aria-hidden="true" class={['text-xs', sort.key !== key && 'opacity-0 group-hover:opacity-50']}>
        {sort.key === key && sort.direction === 'desc' ? '▼' : '▲'}
      </span>
    </button>
  </th>
{/snippet}

<table aria-label={label} class="w-full border-collapse text-sm">
  <thead>
    <tr class="border-b border-line text-left text-ink-muted">
      {#if ranked}
        <th scope="col" class="w-12 py-2 pr-2 font-medium">{t.ranking.columns.position}</th>
      {/if}
      {@render header('title', t.ranking.columns.title, '')}
      {@render header('owned', t.ranking.columns.owned, 'w-24')}
      {@render header('position', t.ranking.columns.rank, 'w-20')}
      {@render header('metascore', t.ranking.columns.metascore, 'w-24')}
      {@render header('hltbMain', t.ranking.columns.main, 'w-20')}
      {@render header('hltbMainExtra', t.ranking.columns.mainExtra, 'w-28')}
    </tr>
  </thead>
  <tbody>
    {#each rows as row, index (gameOf(row).id)}
      {@const game = gameOf(row)}
      {@const rank = rankOf(row)}
      <tr class="border-b border-line hover:bg-surface">
        {#if ranked}
          <td class="py-1.5 pr-2 text-ink-muted">{index + 1}</td>
        {/if}
        <td class="py-1.5 pr-2">
          <button
            type="button"
            aria-label={t.lists.open(game.title)}
            onclick={() => onopen(game)}
            class="cursor-pointer text-left font-medium hover:text-accent">{game.title}</button
          >
        </td>
        <td class="py-1.5 pr-2">
          {#if game.owned}
            <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 text-success">
              <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          {:else}
            <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 text-ink-muted opacity-60">
              <path d="M4.5 4.5l7 7m0-7l-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          {/if}
          <span class="sr-only">{game.owned ? t.ranking.ownedValue.yes : t.ranking.ownedValue.no}</span>
        </td>
        <td class="py-1.5 pr-2 font-semibold">{rank ?? t.common.notSet}</td>
        <td class="py-1.5 pr-2">{game.metascore ?? t.common.notSet}</td>
        <td class="py-1.5 pr-2">{formatDuration(game.hltbMain, t)}</td>
        <td class="py-1.5">{formatDuration(game.hltbMainExtra, t)}</td>
      </tr>
    {/each}
  </tbody>
</table>
