<!--
  FillChoiceDialog
  The queue of choices of the filling of missing metadata: one game at a time with its results,
  kept in memory. Choose applies a result (empty fields only, no API call), Skip leaves the game,
  Stop choosing ends the queue; so does closing the window. Keys 1 to 9 choose, S skips.
  A result that is another game of the library is greyed out with its title: it cannot be chosen.
-->
<script lang="ts">
  import { thumbnailUrl } from '$presentation/format/images';
  import { t } from '$presentation/i18n/locale';
  import type { ChoiceQueue, MetadataFill } from '$presentation/stores/metadataFill.svelte';
  import Button from './Button.svelte';
  import GameCover from './GameCover.svelte';
  import Modal from './Modal.svelte';
  import RawgCredit from './RawgCredit.svelte';

  let { fill, queue }: { fill: MetadataFill; queue: ChoiceQueue } = $props();

  let open = $state(true);

  function handleClose(): void {
    // Closed by Escape or the close button: the rest of the queue is left to do by hand
    if (fill.queue !== null) fill.stopChoosing();
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey || fill.applying) return;
    if (event.key === 's' || event.key === 'S') {
      event.preventDefault();
      fill.skip();
      return;
    }
    const offer = /^[1-9]$/.test(event.key) ? queue.current.candidates[Number(event.key) - 1] : undefined;
    if (offer === undefined) return;
    event.preventDefault();
    void fill.choose(offer);
  }
</script>

<svelte:window {onkeydown} />

<Modal
  bind:open
  title={t.fill.queueTitle(t.providers[queue.provider], queue.position, queue.total)}
  size="lg"
  onclose={handleClose}
>
  <p class="text-sm text-ink-muted">{t.fill.queueIntro(queue.current.title)}</p>
  <p class="mb-3 text-xs text-ink-muted">{t.fill.queueShortcuts}</p>
  <ol class="flex flex-col divide-y divide-line">
    {#each queue.current.candidates as offer, index (`${queue.current.gameId}-${offer.candidate.externalId}`)}
      {@const candidate = offer.candidate}
      <li class={['flex items-center gap-3 py-2', offer.takenBy !== null && 'opacity-60']}>
        <span class="w-4 text-center text-xs font-semibold text-ink-muted" aria-hidden="true">
          {index < 9 ? index + 1 : ''}
        </span>
        <GameCover url={thumbnailUrl(candidate)} title={candidate.title} />
        <div class="min-w-0 flex-1">
          <p class="font-medium">{candidate.title}</p>
          <p class="text-xs text-ink-muted">
            {candidate.releaseDate === null ? t.releaseState.tba : t.metadata.released(candidate.releaseDate)}
            {#if candidate.platformNames.length > 0}· {candidate.platformNames.join(', ')}{/if}
          </p>
          {#if offer.takenBy !== null}
            <p class="text-xs font-medium text-ink-muted">{t.fill.takenBy(offer.takenBy)}</p>
          {/if}
        </div>
        <Button
          variant="primary"
          disabled={fill.applying || offer.takenBy !== null}
          aria-label={index < 9 ? t.fill.chooseNumber(index + 1, candidate.title) : `${t.metadata.choose} ${candidate.title}`}
          onclick={() => void fill.choose(offer)}>{t.metadata.choose}</Button
        >
      </li>
    {/each}
  </ol>
  {#snippet footer()}
    {#if queue.provider === 'rawg'}
      <div class="mr-auto self-center"><RawgCredit /></div>
    {/if}
    <Button disabled={fill.applying} onclick={() => fill.stopChoosing()}>{t.fill.stopChoosing}</Button>
    <Button disabled={fill.applying} onclick={() => fill.skip()}>{t.fill.skip}</Button>
  {/snippet}
</Modal>
