<!--
  RankingTable
  The ranked games of the view: position, position in the filtered view when filters are active,
  title, list (owned or wish list), manual rank, Metascore, Main and Main + Extra. Finished and
  abandoned games, when shown, come in a table of their own, without position.
  A click on a column header sorts by that column (sortRanking): a display sort, positions do not
  change. A click on the position header goes back to the ranking order.
-->
<script lang="ts">
  import type { RankingSort, SortKey } from '../../application/dto/rankingSort.dto';
  import type { FilteredRankedGame } from '../../application/services/filterGames.service';
  import type { Game } from '../../domain/entities/Game';
  import { formatDuration } from '$presentation/format/duration';
  import { t } from '$presentation/i18n/locale';

  interface Props {
    /** Ranked games, or finished ones for the separate section */
    rows: readonly FilteredRankedGame[] | readonly Game[];
    /** Shows the position in the filtered view */
    filtered: boolean;
    /** The name of the table */
    label: string;
    /** The column the rows are sorted by */
    sort: RankingSort;
    /** A click on a column header */
    onsort: (key: SortKey) => void;
    onopen: (game: Game) => void;
  }

  let { rows, filtered, label, sort, onsort, onopen }: Props = $props();

  /** The game of a row, ranked or not */
  function gameOf(row: FilteredRankedGame | Game): Game {
    return 'game' in row ? row.game : row;
  }

  function positionOf(row: FilteredRankedGame | Game): FilteredRankedGame | null {
    return 'game' in row ? row : null;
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
        {@render header('position', t.ranking.columns.position, 'w-12')}
        {#if filtered}
          <th scope="col" class="w-16 py-2 pr-2 font-medium">{t.ranking.columns.filteredPosition}</th>
        {/if}
      {/if}
      {@render header('title', t.ranking.columns.title, '')}
      {@render header('list', t.ranking.columns.list, 'w-24')}
      {@render header('manualRank', t.ranking.columns.manualRank, 'w-24')}
      {@render header('metascore', t.ranking.columns.metascore, 'w-24')}
      {@render header('hltbMain', t.ranking.columns.main, 'w-20')}
      {@render header('hltbMainExtra', t.ranking.columns.mainExtra, 'w-28')}
    </tr>
  </thead>
  <tbody>
    {#each rows as row (gameOf(row).id)}
      {@const game = gameOf(row)}
      {@const position = positionOf(row)}
      <tr class="border-b border-line hover:bg-surface">
        {#if position !== null}
          <td class="py-1.5 pr-2 font-semibold">{position.position}</td>
          {#if filtered}
            <td class="py-1.5 pr-2 text-accent-strong">{position.filteredPosition}</td>
          {/if}
        {/if}
        <td class="py-1.5 pr-2">
          <button
            type="button"
            aria-label={t.lists.open(game.title)}
            onclick={() => onopen(game)}
            class="cursor-pointer text-left font-medium hover:text-accent">{game.title}</button
          >
        </td>
        <td class="py-1.5 pr-2 text-ink-muted">{game.owned ? t.gameLists.owned : t.gameLists.wishlist}</td>
        <td class="py-1.5 pr-2">{game.manualRank ?? t.common.notSet}</td>
        <td class="py-1.5 pr-2">{game.metascore ?? t.common.notSet}</td>
        <td class="py-1.5 pr-2">{formatDuration(game.hltbMain, t)}</td>
        <td class="py-1.5">{formatDuration(game.hltbMainExtra, t)}</td>
      </tr>
    {/each}
  </tbody>
</table>
