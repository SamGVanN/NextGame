<!--
  ListsPage
  The "Lists" page: owned games and wish list side by side, each in its order. Drag a game to
  change its rank; a click opens its sheet; "Add a game" starts the addition; "Got it" moves a
  wish-list game to the top of the owned games, with the source chosen in its menu. The search and
  "Add a game" stand together in the middle: a game not found is added from the title searched.
  The "Manage" menu
  holds the maintenance: "Fill missing metadata" fills the empty fields of every game from RAWG
  or IGDB, asks for the games with several results, then shows what is left to do, its progress
  in a banner; the lists of values have their own page, linked from there. A search in the titles
  keeps only the matching games of both lists; the drag and drop is off while it is typed, which a
  banner says, with a way to clear it, or to add the title when no game matches.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import type { MetadataProviderId } from '../../domain/types/GameMetadata';
  import AddGameDialog from '$presentation/components/AddGameDialog.svelte';
  import Banner from '$presentation/components/Banner.svelte';
  import FillChoiceDialog from '$presentation/components/FillChoiceDialog.svelte';
  import FillSummaryDialog from '$presentation/components/FillSummaryDialog.svelte';
  import Button from '$presentation/components/Button.svelte';
  import GameColumn from '$presentation/components/GameColumn.svelte';
  import GameSheet from '$presentation/components/GameSheet.svelte';
  import MenuButton from '$presentation/components/MenuButton.svelte';
  import PageHeader from '$presentation/components/PageHeader.svelte';
  import RawgCredit from '$presentation/components/RawgCredit.svelte';
  import TextField from '$presentation/components/TextField.svelte';
  import type { GameFormValues } from '$presentation/forms/gameForm';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';

  const { games, metadataFill, notifications, referenceLists, useCases } = getAppState();

  /** The "Manage" menu: the metadata fill, greyed out while one runs, then the lists of values */
  const moreItems = $derived.by(() => {
    const busy = games.lists === null || metadataFill.running !== null || metadataFill.queue !== null;
    const fill = (provider: MetadataProviderId) => ({
      value: provider,
      label: t.fill.fromProvider(t.providers[provider]),
      disabled: busy,
    });
    return [fill('rawg'), fill('igdb'), { value: 'values' as const, label: t.lists.manageValues, href: '/lists/values', separated: true }];
  });

  /** The addition open, from the title to start with */
  let adding = $state<{ title: string } | null>(null);
  /** Part of a title: only the games of both lists that have it are shown */
  let search = $state('');
  const searched = $derived(search.trim());
  const searching = $derived(searched !== '');
  const shown = $derived(games.lists === null ? null : useCases.searchGameLists(games.lists, search));
  /** The games shown during a search, finished ones included */
  const found = $derived(
    shown === null
      ? 0
      : [shown.owned, shown.wishlist].reduce((count, list) => count + list.ranked.length + list.unranked.length, 0)
  );

  /** Escape in the search clears it */
  function onSearchKey(event: KeyboardEvent): void {
    if (event.key === 'Escape' && search !== '') {
      event.preventDefault();
      search = '';
    }
  }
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
  <MenuButton
    label={t.lists.more}
    icon="⚙"
    caret
    menuLabel={t.lists.more}
    items={moreItems}
    onchoose={(choice) => {
      if (choice !== 'values') void metadataFill.start(choice);
    }}
  />
</div>

{#if shown !== null}
  <div class="mx-auto mb-4 flex w-full max-w-2xl items-end gap-2">
    <div class="flex-1">
      <TextField
        label={t.lists.search}
        type="search"
        placeholder={t.lists.searchPlaceholder}
        bind:value={search}
        onkeydown={onSearchKey}
      />
    </div>
    <Button variant="primary" onclick={() => (adding = { title: searched })}>
      <span aria-hidden="true">+</span>{t.lists.addGame}
    </Button>
  </div>

  {#if metadataFill.running !== null}
    <Banner>
      <span class="font-semibold text-accent-strong">
        {metadataFill.progress === null
          ? t.fill.starting(t.providers[metadataFill.running])
          : t.fill.progress(t.providers[metadataFill.running], metadataFill.progress.done, metadataFill.progress.total)}
      </span>
      {#snippet actions()}
        <Button disabled={metadataFill.stopping} onclick={() => metadataFill.stop()}>
          {metadataFill.stopping ? t.fill.stopping : t.fill.stop}
        </Button>
      {/snippet}
    </Banner>
  {/if}

  {#if searching}
    <Banner>
      {#if found > 0}
        <span class="font-semibold text-accent-strong">{t.lists.matches(found, searched)}</span>
        <span class="text-xs text-ink-muted">{t.lists.searchDragOff}</span>
      {:else}
        <span class="font-semibold text-accent-strong">{t.lists.noGameMatches(searched)}</span>
      {/if}
      {#snippet actions()}
        {#if found === 0}
          <Button variant="primary" onclick={() => (adding = { title: searched })}>
            <span aria-hidden="true">+</span>{t.lists.addTitled(searched)}
          </Button>
        {/if}
        <Button onclick={() => (search = '')}><span aria-hidden="true">↺</span>{t.lists.clearSearch}</Button>
      {/snippet}
    </Banner>
  {/if}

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

{#if adding !== null}
  <AddGameDialog
    owned={false}
    title={adding.title}
    oncancel={() => (adding = null)}
    oncontinue={(values) => {
      adding = null;
      sheet = { gameId: null, initial: values };
    }}
  />
{/if}
{#if sheet !== null}
  {#key sheet}
    <GameSheet gameId={sheet.gameId} initial={sheet.initial} onclose={() => (sheet = null)} />
  {/key}
{/if}
{#if metadataFill.queue !== null}
  <FillChoiceDialog fill={metadataFill} queue={metadataFill.queue} />
{/if}
<!-- Hidden while a sheet opened from it is shown, then back until the user closes it -->
{#if metadataFill.summary !== null && sheet === null}
  <FillSummaryDialog
    summary={metadataFill.summary}
    onopen={(gameId) => (sheet = { gameId, initial: null })}
    onclose={() => metadataFill.closeSummary()}
  />
{/if}
