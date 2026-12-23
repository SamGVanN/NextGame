<!--
  RankEditor
  The rank of a game that can move, on its card: a click turns it into a field where a new rank is
  typed. Enter, or leaving the field, moves the game there, as a drag and drop would; Escape keeps
  it where it is. A rank past the end of the list puts the game last, below 1 first.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';

  interface Props {
    title: string;
    rank: number;
    /** Number of ranked games in the list: the last rank */
    count: number;
    /**
     * A new rank was typed
     * @param newRank Between 1 and count, other than rank
     */
    onrank: (newRank: number) => void;
  }

  let { title, rank, count, onrank }: Props = $props();

  /** The field is open */
  let editing = $state(false);

  /** Focuses the field and selects the rank in it, so that a number typed replaces it */
  function focus(node: HTMLInputElement): void {
    node.focus();
    node.select();
  }

  /**
   * Closes the field; moves the game if a rank other than its own was typed
   * @param typed What the field holds, or null to keep the game where it is
   */
  function close(typed: string | null): void {
    // Once closed by Enter or Escape, the blur of the removed field does nothing more
    if (!editing) return;
    editing = false;
    if (typed === null || typed.trim() === '') return;
    const value = Number(typed);
    if (!Number.isFinite(value)) return;
    const newRank = Math.min(Math.max(Math.round(value), 1), count);
    if (newRank !== rank) onrank(newRank);
  }

  function onkeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      close(event.currentTarget.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close(null);
    }
  }
</script>

{#if editing}
  <input
    type="number"
    inputmode="numeric"
    min="1"
    max={count}
    step="1"
    value={rank}
    aria-label={t.lists.newRank(title, count)}
    {onkeydown}
    onblur={(event) => close(event.currentTarget.value)}
    {@attach focus}
    class="w-12 shrink-0 self-center rounded border border-accent bg-surface px-1 text-center text-sm font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
  />
{:else}
  <button
    type="button"
    data-testid="rank"
    aria-label={t.lists.changeRank(title, rank)}
    title={t.lists.changeRankHint}
    onclick={() => (editing = true)}
    class="w-7 shrink-0 cursor-text self-center rounded text-center text-sm font-semibold text-ink-muted hover:bg-surface hover:text-ink"
  >{rank}</button>
{/if}
