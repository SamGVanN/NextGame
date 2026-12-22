<!--
  RankingPage
  The "Ranking" page: both lists ranked together (ranking-rules.md), with filters, and on demand
  the finished and abandoned games in a section of their own. The top 3 of the view stands on a
  podium above the filters. A click on a title opens its sheet.
  The tables can be sorted by a column, for the session (sortRanking): the ranking, its positions
  and the podium do not change, and a notice says so with a way back to the ranking order.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import Button from '$presentation/components/Button.svelte';
  import Checkbox from '$presentation/components/Checkbox.svelte';
  import GameSheet from '$presentation/components/GameSheet.svelte';
  import PageHeader from '$presentation/components/PageHeader.svelte';
  import RankingFilters from '$presentation/components/RankingFilters.svelte';
  import RankingPodium from '$presentation/components/RankingPodium.svelte';
  import RankingTable from '$presentation/components/RankingTable.svelte';
  import RawgCredit from '$presentation/components/RawgCredit.svelte';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';

  const { games, filters, rankingSort } = getAppState();

  // The ranking is computed by getRanking; filterGames only keeps some games and numbers them
  const view = $derived(games.ranking === null ? null : filters.apply(games.ranking));
  // The tables only: the podium stays in ranking order, what to play next
  const sorted = $derived(view === null ? null : rankingSort.apply(view));
  const sortName = $derived(t.ranking.sort.names[rankingSort.current.key]);
  const missing = $derived(view === null || rankingSort.isRankingOrder ? 0 : rankingSort.missing(view));
  let openGameId = $state<string | null>(null);

  function open(game: Game): void {
    openGameId = game.id;
  }
</script>

<div class="flex items-start justify-between gap-4">
  <PageHeader title={t.pages.ranking.title} intro={t.pages.ranking.intro} />
  <Checkbox label={t.ranking.showFinished} checked={games.showFinished} onchange={(checked) => games.setShowFinished(checked)} />
</div>

{#if view !== null && view.ranked.length > 0}
  <RankingPodium rows={view.ranked} filtered={filters.isActive} onopen={open} />
{/if}

<RankingFilters />

{#if view !== null && sorted !== null && games.ranking !== null}
  {#if !rankingSort.isRankingOrder}
    <div
      role="status"
      class="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-card border border-accent/30 bg-accent-soft px-4 py-2.5"
    >
      <div class="flex flex-col gap-0.5 text-sm">
        <span class="font-semibold text-accent-strong">{t.ranking.sort.notice(sortName)}</span>
        {#if missing > 0}
          <span class="text-xs text-ink-muted">{t.ranking.sort.missing(missing, sortName)}</span>
        {/if}
      </div>
      <Button onclick={() => rankingSort.reset()}><span aria-hidden="true">↺</span>{t.ranking.sort.back}</Button>
    </div>
  {/if}
  <p class="mb-2 text-xs text-ink-muted">{t.ranking.count(view.ranked.length, games.ranking.ranked.length)}</p>
  {#if games.ranking.ranked.length === 0}
    <p class="rounded-card border border-dashed border-line p-4 text-sm text-ink-muted">{t.ranking.empty}</p>
  {:else if view.ranked.length === 0}
    <p class="rounded-card border border-dashed border-line p-4 text-sm text-ink-muted">{t.ranking.noMatch}</p>
  {:else}
    <RankingTable
      rows={sorted.ranked}
      label={t.pages.ranking.title}
      sort={rankingSort.current}
      onsort={(key) => rankingSort.toggle(key)}
      onopen={open}
    />
  {/if}

  {#if games.showFinished && sorted.finished.length > 0}
    <section aria-labelledby="finished-title" class="mt-6">
      <h2 id="finished-title" class="mb-2 text-base font-semibold">{t.ranking.finishedTitle}</h2>
      <RankingTable
        rows={sorted.finished}
        label={t.ranking.finishedTitle}
        sort={rankingSort.current}
        onsort={(key) => rankingSort.toggle(key)}
        onopen={open}
      />
    </section>
  {/if}
  <footer class="mt-6"><RawgCredit /></footer>
{/if}

{#if openGameId !== null}
  {#key openGameId}
    <GameSheet gameId={openGameId} onclose={() => (openGameId = null)} />
  {/key}
{/if}
