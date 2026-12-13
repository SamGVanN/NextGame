<!--
  RankingPage
  The "Ranking" page: both lists ranked together (ranking-rules.md), with filters, and on demand
  the finished and abandoned games in a section of their own. The top 3 of the view stands on a
  podium above the filters. A click on a title opens its sheet.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import Checkbox from '$presentation/components/Checkbox.svelte';
  import GameSheet from '$presentation/components/GameSheet.svelte';
  import PageHeader from '$presentation/components/PageHeader.svelte';
  import RankingFilters from '$presentation/components/RankingFilters.svelte';
  import RankingPodium from '$presentation/components/RankingPodium.svelte';
  import RankingTable from '$presentation/components/RankingTable.svelte';
  import RawgCredit from '$presentation/components/RawgCredit.svelte';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';

  const { games, filters } = getAppState();

  // The ranking is computed by getRanking; filterGames only keeps some games and numbers them
  const view = $derived(games.ranking === null ? null : filters.apply(games.ranking));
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

{#if view !== null && games.ranking !== null}
  <p class="mb-2 text-xs text-ink-muted">{t.ranking.count(view.ranked.length, games.ranking.ranked.length)}</p>
  {#if games.ranking.ranked.length === 0}
    <p class="rounded-card border border-dashed border-line p-4 text-sm text-ink-muted">{t.ranking.empty}</p>
  {:else if view.ranked.length === 0}
    <p class="rounded-card border border-dashed border-line p-4 text-sm text-ink-muted">{t.ranking.noMatch}</p>
  {:else}
    <RankingTable rows={view.ranked} filtered={filters.isActive} label={t.pages.ranking.title} onopen={open} />
  {/if}

  {#if games.showFinished && view.finished.length > 0}
    <section aria-labelledby="finished-title" class="mt-6">
      <h2 id="finished-title" class="mb-2 text-base font-semibold">{t.ranking.finishedTitle}</h2>
      <RankingTable rows={view.finished} filtered={false} label={t.ranking.finishedTitle} onopen={open} />
    </section>
  {/if}
  <footer class="mt-6"><RawgCredit /></footer>
{/if}

{#if openGameId !== null}
  {#key openGameId}
    <GameSheet gameId={openGameId} onclose={() => (openGameId = null)} />
  {/key}
{/if}
