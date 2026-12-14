<!--
  CandidatePicker
  The results of a search that does not designate one game by itself: the user chooses the right
  one, or none. Nothing is applied before a choice.
-->
<script lang="ts">
  import { thumbnailUrl } from '$presentation/format/images';
  import { t } from '$presentation/i18n/locale';
  import type { MetadataSearch } from '$presentation/stores/metadataSearch.svelte';
  import Button from './Button.svelte';
  import GameCover from './GameCover.svelte';
  import Modal from './Modal.svelte';
  import RawgCredit from './RawgCredit.svelte';

  let { search }: { search: MetadataSearch } = $props();

  const pending = $derived(search.pending);
  let open = $state(false);

  $effect(() => {
    open = pending !== null;
  });

  function handleClose(): void {
    // Closed without a choice (Escape, close button, Cancel)
    if (search.pending !== null) search.cancel();
  }
</script>

<Modal bind:open title={pending === null ? '' : t.metadata.pickerTitle(t.providers[pending.provider])} size="lg" onclose={handleClose}>
  {#if pending !== null}
    <p class="mb-3 text-sm text-ink-muted">{t.metadata.pickerIntro(pending.title)}</p>
    <ul class="flex flex-col divide-y divide-line">
      {#each pending.candidates as candidate (`${candidate.provider}-${candidate.externalId}`)}
        <li class="flex items-center gap-3 py-2">
          <GameCover url={thumbnailUrl(candidate)} title={candidate.title} />
          <div class="min-w-0 flex-1">
            <p class="font-medium">{candidate.title}</p>
            <p class="text-xs text-ink-muted">
              {candidate.releaseDate === null ? t.releaseState.tba : t.metadata.released(candidate.releaseDate)}
              {#if candidate.platformNames.length > 0}· {candidate.platformNames.join(', ')}{/if}
            </p>
          </div>
          <Button
            variant="primary"
            aria-label={`${t.metadata.choose} ${candidate.title}`}
            onclick={() => search.choose(candidate)}>{t.metadata.choose}</Button
          >
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet footer()}
    {#if pending?.provider === 'rawg'}
      <div class="mr-auto self-center"><RawgCredit /></div>
    {/if}
    <Button onclick={() => (open = false)}>{t.common.cancel}</Button>
  {/snippet}
</Modal>
