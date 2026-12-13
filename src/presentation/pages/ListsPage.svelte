<!--
  ListsPage
  The "Lists" page: owned games and wish list side by side, each in its order. Drag a game to
  change its rank; a click opens its sheet; "Add a game" starts the addition.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import AddGameDialog from '$presentation/components/AddGameDialog.svelte';
  import Button from '$presentation/components/Button.svelte';
  import GameColumn from '$presentation/components/GameColumn.svelte';
  import GameSheet from '$presentation/components/GameSheet.svelte';
  import PageHeader from '$presentation/components/PageHeader.svelte';
  import RawgCredit from '$presentation/components/RawgCredit.svelte';
  import type { GameFormValues } from '$presentation/forms/gameForm';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';

  const { games } = getAppState();

  let adding = $state(false);
  /** The sheet open: a stored game, or a new one with its fields */
  let sheet = $state.raw<{ gameId: string | null; initial: GameFormValues | null } | null>(null);

  function open(game: Game): void {
    sheet = { gameId: game.id, initial: null };
  }

  function move(gameId: string, newRank: number): void {
    // A failure is shown by the store, which reads the lists again
    void games.moveGame({ gameId, newRank });
  }
</script>

<div class="flex items-start justify-between gap-4">
  <PageHeader title={t.pages.lists.title} intro={t.pages.lists.intro} />
  <Button variant="primary" onclick={() => (adding = true)}>{t.lists.addGame}</Button>
</div>

{#if games.lists !== null}
  <p class="mb-3 text-xs text-ink-muted">{t.lists.dragHint}</p>
  <div class="flex gap-6">
    <GameColumn title={t.gameLists.owned} group="owned" list={games.lists.owned} onmove={move} onopen={open} />
    <GameColumn title={t.gameLists.wishlist} group="wishlist" list={games.lists.wishlist} onmove={move} onopen={open} />
  </div>
  <footer class="mt-6"><RawgCredit /></footer>
{/if}

{#if adding}
  <AddGameDialog
    owned={true}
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
