<!--
  GameColumn
  One list of games: the ranked ones in their order, sortable by drag and drop inside the list or
  by typing a new rank on a card, then the finished and abandoned ones, folded and not sortable. On
  the wish list, each card can move its game to the owned games. While a search keeps only some
  games, both are off: a position among the games shown is not a rank.
-->
<script lang="ts">
  import type { GameList } from '../../application/use-cases/listGames.useCase';
  import type { Game } from '../../domain/entities/Game';
  import { sortable } from '$presentation/dnd/sortable';
  import { t } from '$presentation/i18n/locale';
  import GameCard from './GameCard.svelte';

  interface Props {
    title: string;
    /** Name of the list for the drag and drop: a game cannot be dropped into the other list */
    group: string;
    list: GameList;
    /** False while a search keeps only some games of the list: the drag and drop is off */
    complete?: boolean;
    /**
     * A game was dropped at another place, or its new rank typed
     * @param gameId The game
     * @param newRank Its new rank, from 1
     */
    onmove: (gameId: string, newRank: number) => void;
    onopen: (game: Game) => void;
    /** Given only on the wish list: each card gets a "Got it" button */
    onowned?: ((game: Game, sourceId: string | null) => void) | undefined;
  }

  let { title, group, list, complete = true, onmove, onopen, onowned }: Props = $props();

  const headingId = $props.id();
</script>

<section aria-labelledby={headingId} class="flex min-w-0 flex-1 flex-col gap-2">
  <h2 id={headingId} class="text-base font-semibold">
    {title} <span class="text-sm font-normal text-ink-muted">({list.ranked.length})</span>
  </h2>
  {#if list.ranked.length === 0}
    <p class="rounded-card border border-dashed border-line p-4 text-sm text-ink-muted">
      {complete ? t.lists.empty : t.lists.noMatch}
    </p>
  {/if}
  <ol
    aria-label={title}
    class="flex flex-col gap-2"
    {@attach complete && sortable({ group, onmove: (gameId, newIndex) => onmove(gameId, newIndex + 1) })}
  >
    {#each list.ranked as game (game.id)}
      <li data-id={game.id}>
        <GameCard
          {game}
          {onopen}
          {onowned}
          movable={complete}
          count={list.ranked.length}
          onrank={(newRank) => onmove(game.id, newRank)}
        />
      </li>
    {/each}
  </ol>
  {#if list.unranked.length > 0}
    <!-- Unfolded during a search, so that a finished game found is seen -->
    <details class="mt-2" open={!complete}>
      <summary class="cursor-pointer text-sm text-ink-muted">{t.lists.finished(list.unranked.length)}</summary>
      <ul class="mt-2 flex flex-col gap-2">
        {#each list.unranked as game (game.id)}
          <li><GameCard {game} {onopen} {onowned} /></li>
        {/each}
      </ul>
    </details>
  {/if}
</section>
