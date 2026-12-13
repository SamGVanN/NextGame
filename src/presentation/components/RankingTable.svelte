<!--
  RankingTable
  The ranked games in ranking order, as getRanking computed it: position, position in the filtered
  view when filters are active, title, manual rank, Metascore, Main and Main + Extra. Finished and
  abandoned games, when shown, come in a table of their own, without position.
-->
<script lang="ts">
  import type { FilteredRankedGame } from '../../application/services/filterGames.service';
  import type { Game } from '../../domain/entities/Game';
  import { formatDuration } from '$presentation/format/duration';
  import { t } from '$presentation/i18n/locale';

  interface Props {
    /** Ranked games, or finished ones for the separate section */
    rows: readonly FilteredRankedGame[] | readonly Game[];
    /** Shows the position in the filtered view */
    filtered: boolean;
    /** The table of the finished and abandoned games: no position */
    label: string;
    onopen: (game: Game) => void;
  }

  let { rows, filtered, label, onopen }: Props = $props();

  /** The game of a row, ranked or not */
  function gameOf(row: FilteredRankedGame | Game): Game {
    return 'game' in row ? row.game : row;
  }

  function positionOf(row: FilteredRankedGame | Game): FilteredRankedGame | null {
    return 'game' in row ? row : null;
  }

  const ranked = $derived(rows.length > 0 && 'game' in rows[0]!);
</script>

<table aria-label={label} class="w-full border-collapse text-sm">
  <thead>
    <tr class="border-b border-line text-left text-ink-muted">
      {#if ranked}
        <th scope="col" class="w-12 py-2 pr-2 font-medium">{t.ranking.columns.position}</th>
        {#if filtered}
          <th scope="col" class="w-16 py-2 pr-2 font-medium">{t.ranking.columns.filteredPosition}</th>
        {/if}
      {/if}
      <th scope="col" class="py-2 pr-2 font-medium">{t.ranking.columns.title}</th>
      <th scope="col" class="w-24 py-2 pr-2 font-medium">{t.ranking.columns.manualRank}</th>
      <th scope="col" class="w-24 py-2 pr-2 font-medium">{t.ranking.columns.metascore}</th>
      <th scope="col" class="w-20 py-2 pr-2 font-medium">{t.ranking.columns.main}</th>
      <th scope="col" class="w-28 py-2 font-medium">{t.ranking.columns.mainExtra}</th>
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
        <td class="py-1.5 pr-2">{game.manualRank ?? t.common.notSet}</td>
        <td class="py-1.5 pr-2">{game.metascore ?? t.common.notSet}</td>
        <td class="py-1.5 pr-2">{formatDuration(game.hltbMain, t)}</td>
        <td class="py-1.5">{formatDuration(game.hltbMainExtra, t)}</td>
      </tr>
    {/each}
  </tbody>
</table>
