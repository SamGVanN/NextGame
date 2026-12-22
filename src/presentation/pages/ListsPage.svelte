<!--
  ListsPage
  The "Lists" page: owned games and wish list side by side, each in its order. Drag a game to
  change its rank; a click opens its sheet; "Add a game" starts the addition; "Got it" moves a
  wish-list game to the top of the owned games, with the source chosen in its menu. The lists of values have their own page, linked
  from here. A search in the titles keeps only the matching games of both lists; the drag and
  drop is off while it is typed.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import AddGameDialog from '$presentation/components/AddGameDialog.svelte';
  import Button from '$presentation/components/Button.svelte';
  import GameColumn from '$presentation/components/GameColumn.svelte';
  import GameSheet from '$presentation/components/GameSheet.svelte';
  import PageHeader from '$presentation/components/PageHeader.svelte';
  import RawgCredit from '$presentation/components/RawgCredit.svelte';
  import TextField from '$presentation/components/TextField.svelte';
  import type { GameFormValues } from '$presentation/forms/gameForm';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';

  const { games, notifications, referenceLists, useCases } = getAppState();

  let adding = $state(false);
  /** Part of a title: only the games of both lists that have it are shown */
  let search = $state('');
  const searching = $derived(search.trim() !== '');
  const shown = $derived(games.lists === null ? null : useCases.searchGameLists(games.lists, search));
  /** The sheet open: a stored game, or a new one with its fields */
  let sheet = $state.raw<{ gameId: string | null; initial: GameFormValues | null } | null>(null);

  function open(game: Game): void {
    sheet = { gameId: game.id, initial: null };
  }

  function move(gameId: string, newRank: number): void {
    // A failure is shown by the store, which reads the lists again
    void games.moveGame({ gameId, newRank });
  }

  /**
   * "Got it": the game is bought. A ranked game goes to the top of the owned games, with the
   * source chosen in the menu; without source, the message says to set it later.
   */
  async function markOwned(game: Game, sourceId: string | null): Promise<void> {
    const moved = await games.setOwned({ gameId: game.id, owned: true, sourceId });
    if (!moved.ok) return;
    const unranked = game.manualRank === null;
    const source = sourceId === null ? null : referenceLists.label('sources', sourceId);
    if (source === null) {
      notifications.success((unranked ? t.lists.movedToOwnedUnranked : t.lists.movedToOwned)(game.title));
    } else {
      notifications.success((unranked ? t.lists.movedToOwnedUnrankedFrom : t.lists.movedToOwnedFrom)(game.title, source));
    }
  }
</script>

<div class="flex items-start justify-between gap-4">
  <PageHeader title={t.pages.lists.title} intro={t.pages.lists.intro} />
  <div class="flex shrink-0 items-center gap-2">
    <a
      href="/lists/values"
      class="inline-flex items-center rounded-card border border-line bg-panel px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface"
    >
      {t.lists.manageValues}
    </a>
    <Button variant="primary" onclick={() => (adding = true)}>{t.lists.addGame}</Button>
  </div>
</div>

{#if shown !== null}
  <div class="mb-3 flex items-end gap-4">
    <div class="w-72">
      <TextField label={t.lists.search} type="search" placeholder={t.lists.searchPlaceholder} bind:value={search} />
    </div>
    <p class="pb-2 text-xs text-ink-muted">{searching ? t.lists.searchDragHint : t.lists.dragHint}</p>
  </div>
  <div class="flex gap-6">
    <GameColumn
      title={t.gameLists.owned}
      group="owned"
      list={shown.owned}
      complete={!searching}
      onmove={move}
      onopen={open}
    />
    <GameColumn
      title={t.gameLists.wishlist}
      group="wishlist"
      list={shown.wishlist}
      complete={!searching}
      onmove={move}
      onopen={open}
      onowned={(game, sourceId) => void markOwned(game, sourceId)}
    />
  </div>
  <footer class="mt-6"><RawgCredit /></footer>
{/if}

{#if adding}
  <AddGameDialog
    owned={false}
    oncancel={() => (adding = false)}
    oncontinue={(values) => {
      adding = false;
      sheet = { gameId: null, initial: values };
    }}
  />
{/if}
{#if sheet !== null}
  {#key sheet}
    <GameSheet gameId={sheet.gameId} initial={sheet.initial} onclose={() => (sheet = null)} />
  {/key}
{/if}
