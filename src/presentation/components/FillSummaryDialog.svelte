<!--
  FillSummaryDialog
  The report of the filling of missing metadata: how many games were completed, the games left to
  complete by hand and why, the failures with what to do, the backup made first. A click on a game
  opens its sheet: the page hides the report meanwhile and shows it again when the sheet closes.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';
  import type { FillSummary, ToDoGame } from '$presentation/stores/metadataFill.svelte';
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';

  interface Props {
    summary: FillSummary;
    /** Opens the sheet of a game */
    onopen: (gameId: string) => void;
    /** The user closed the report */
    onclose: () => void;
  }

  let { summary, onopen, onclose }: Props = $props();

  let open = $state(true);
  /** Set when a game is opened: the report goes away for the sheet, it is not closed */
  let leaving = false;

  const provider = $derived(t.providers[summary.provider]);

  /** Why a game is left to do, in words */
  function reasonText(game: ToDoGame): string {
    switch (game.reason) {
      case 'no_result':
      case 'id_not_found':
      case 'all_in_library':
        return t.fill.reasons[game.reason](provider);
      case 'in_library':
        return t.fill.reasons.in_library(provider, game.existingTitle ?? '');
      default:
        return t.fill.reasons[game.reason];
    }
  }

  function openGame(gameId: string): void {
    leaving = true;
    onopen(gameId);
  }

  function handleClose(): void {
    if (!leaving) onclose();
  }
</script>

{#snippet gameLink(game: { gameId: string; title: string })}
  <button
    type="button"
    class="text-left font-medium text-accent hover:underline"
    aria-label={t.fill.openGame(game.title)}
    onclick={() => openGame(game.gameId)}
  >
    {game.title}
  </button>
{/snippet}

<Modal bind:open title={t.fill.reportTitle(provider)} size="lg" onclose={handleClose}>
  <div class="flex flex-col gap-4 text-sm">
    <div class="flex flex-col gap-1">
      <p class="font-medium">{t.fill.completed(summary.completed.length)}</p>
      {#if summary.unchanged > 0}<p class="text-ink-muted">{t.fill.unchanged(summary.unchanged)}</p>{/if}
      {#if summary.stopped}<p class="text-ink-muted">{t.fill.stopped}</p>{/if}
      {#if summary.interrupted}<p class="text-danger">{t.fill.interrupted}</p>{/if}
      {#if summary.autoBackup !== null}<p class="text-xs text-ink-muted">{t.fill.backup(summary.autoBackup)}</p>{/if}
    </div>

    {#if summary.toDo.length > 0}
      <section aria-label={t.fill.toDoTitle(summary.toDo.length)}>
        <h3 class="font-semibold">{t.fill.toDoTitle(summary.toDo.length)}</h3>
        <p class="mb-1 text-xs text-ink-muted">{t.fill.toDoIntro}</p>
        <ul class="flex flex-col divide-y divide-line">
          {#each summary.toDo as game (game.gameId)}
            <li class="flex items-baseline justify-between gap-3 py-1.5">
              {@render gameLink(game)}
              <span class="text-right text-xs text-ink-muted">{reasonText(game)}</span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if summary.failed.length > 0}
      <section aria-label={t.fill.failedTitle(summary.failed.length)}>
        <h3 class="font-semibold">{t.fill.failedTitle(summary.failed.length)}</h3>
        <ul class="flex flex-col divide-y divide-line">
          {#each summary.failed as game (game.gameId)}
            <li class="flex flex-col py-1.5">
              {@render gameLink(game)}
              <span class="text-xs text-ink-muted">{game.message} {game.action}</span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if summary.completed.length > 0}
      <details>
        <summary class="cursor-pointer font-semibold">{t.fill.completedList}</summary>
        <ul class="mt-1 flex flex-col gap-1">
          {#each summary.completed as game (game.gameId)}
            <li>{@render gameLink(game)}</li>
          {/each}
        </ul>
      </details>
    {/if}
  </div>
  {#snippet footer()}
    <Button variant="primary" onclick={() => (open = false)}>{t.common.close}</Button>
  {/snippet}
</Modal>
