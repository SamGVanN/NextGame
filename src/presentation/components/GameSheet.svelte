<!--
  GameSheet
  The sheet of a game, in a modal window: every field of domain-model.md. For a stored game it
  saves what changed, searches metadata and deletes the game; for a new one it adds it.
  The verdict (rating, time played and notes) closes the sheet, and comes up right below the banner
  and the title once the game is finished or abandoned. The banner runs across the top with the cover on it, the Metascore beside
  the title; a platform, or the source of an owned game, still to fill in is pointed out. The
  durations come with a link to the HowLongToBeat search for the title, opened in the browser: the
  site has no API, the user copies the durations.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
  import type { MetadataProviderId } from '../../domain/types/GameMetadata';
  import { GAME_MODES, isGameMode } from '../../domain/value-objects/GameMode';
  import { PLAY_STATUSES, isPlayStatus, isRankableStatus } from '../../domain/value-objects/PlayStatus';
  import { RELEASE_STATES, isReleaseState } from '../../domain/value-objects/ReleaseState';
  import { MAX_METASCORE, MAX_PERSONAL_RATING, MIN_METASCORE, MIN_PERSONAL_RATING, PERSONAL_RATING_STEP } from '../../domain/constants';
  import {
    formFromGame,
    gameEdit,
    isComplete,
    isEmptyEdit,
    toAddGameInput,
    type GameFormValues,
  } from '$presentation/forms/gameForm';
  import type { MetadataField } from '$presentation/forms/metadataReview';
  import { enumOptions, referenceOptions } from '$presentation/forms/options';
  import { t } from '$presentation/i18n/locale';
  import { hltbSearchUrl } from '$presentation/links';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import { createMetadataSearch } from '$presentation/stores/metadataSearch.svelte';
  import Button from './Button.svelte';
  import CandidatePicker from './CandidatePicker.svelte';
  import Checkbox from './Checkbox.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import ExternalLink from './ExternalLink.svelte';
  import GameBanner from './GameBanner.svelte';
  import GameCover from './GameCover.svelte';
  import MetadataReview from './MetadataReview.svelte';
  import MetascoreTile from './MetascoreTile.svelte';
  import Modal from './Modal.svelte';
  import MultiSelect from './MultiSelect.svelte';
  import NumberField from './NumberField.svelte';
  import RawgCredit from './RawgCredit.svelte';
  import Select from './Select.svelte';
  import TextArea from './TextArea.svelte';
  import TextField from './TextField.svelte';

  interface Props {
    /** The stored game; null for a new one */
    gameId: string | null;
    /** The fields of a new game; ignored for a stored game */
    initial?: GameFormValues | null;
    /** Called once the window is closed: saved, deleted or cancelled */
    onclose: () => void;
  }

  let { gameId, initial = null, onclose }: Props = $props();

  const { games, referenceLists, notifications, useCases } = getAppState();
  const search = createMetadataSearch({ useCases, notifications, t });

  /** The stored game as last read; null for a new game */
  const game = $derived(gameId === null ? null : games.find(gameId));
  let values = $state<GameFormValues | null>(untrack(() => (game === null ? initial : formFromGame(game))));

  let open = $state(true);
  let saving = $state(false);
  let confirmDelete = $state(false);
  let review = $state.raw<MetadataCandidate | null>(null);

  const edit = $derived(game !== null && values !== null ? gameEdit(game, values) : null);
  /** A stored game whose sheet differs from what is stored */
  const dirty = $derived(edit !== null && !isEmptyEdit(edit));
  const finished = $derived(values !== null && !isRankableStatus(values.status));
  /**
   * Another game of the library with the title, RAWG id or IGDB id of the sheet: a game is kept
   * once. A stored game is checked only on what changes, as updateGame does: two games stored as
   * one before the rule existed stay editable.
   */
  const sameGame = $derived.by(() => {
    if (values === null) return null;
    if (edit === null) return useCases.findSameGame(games.all, values);
    const { title, rawgId, igdbId } = edit.changes;
    return useCases.findSameGame(games.all, { title, rawgId, igdbId }, gameId);
  });

  /** A section after the first one: a line above it sets it apart */
  const SECTION = 'border-t border-line pt-5';

  const statusOptions = enumOptions(PLAY_STATUSES, t.playStatus);
  const releaseOptions = enumOptions(RELEASE_STATES, t.releaseState);
  const modeOptions = enumOptions(GAME_MODES, t.gameMode);
  const listOptions = [
    { value: 'owned', label: t.gameLists.owned },
    { value: 'wishlist', label: t.gameLists.wishlist },
  ];
  // The active entries, plus the archived ones the stored game already uses (domain-model.md)
  const platformOptions = $derived(
    referenceOptions(referenceLists.choices('platforms', game?.platformId == null ? [] : [game.platformId]), t)
  );
  const sourceOptions = $derived(
    referenceOptions(referenceLists.choices('sources', game?.sourceId == null ? [] : [game.sourceId]), t)
  );
  const genreOptions = $derived(referenceOptions(referenceLists.choices('genres', game?.genreIds ?? []), t));

  async function save(): Promise<void> {
    if (values === null) return;
    saving = true;
    if (game === null) {
      const input = toAddGameInput(values);
      const added = input === null ? null : await games.addGame(input);
      if (added?.ok) {
        notifications.success(t.gameSheet.added(added.value.title));
        open = false;
      }
    } else if (edit !== null && !isEmptyEdit(edit)) {
      if (await games.saveGame(game.id, edit)) {
        notifications.success(t.gameSheet.saved);
        open = false;
      }
    } else {
      open = false;
    }
    saving = false;
  }

  async function remove(): Promise<void> {
    if (game === null) return;
    const title = game.title;
    const deleted = await games.deleteGame({ gameId: game.id });
    if (deleted.ok) {
      notifications.success(t.gameSheet.deleted(title));
      open = false;
    }
  }

  function searchMetadata(provider: MetadataProviderId): void {
    if (game === null) return;
    void search.search(provider, game.title, (candidate) => {
      review = candidate;
    });
  }

  async function applyMetadata(replace: MetadataField[]): Promise<void> {
    const candidate = review;
    review = null;
    if (game === null || candidate === null) return;
    const applied = await games.applyMetadata({ gameId: game.id, candidate, replace });
    if (applied.ok) {
      notifications.success(t.metadata.applied);
      // The sheet had no unsaved change: it shows the stored game again
      values = formFromGame(applied.value);
    }
  }

  function setList(value: string | null): void {
    if (values === null) return;
    values.owned = value === 'owned';
    if (!values.owned) values.sourceId = null;
  }
</script>

{#if values !== null}
  {#snippet verdict()}
    {#if values !== null}
      <div class="grid grid-cols-2 gap-3">
        <NumberField
          label={t.fields.rating}
          bind:value={values.rating}
          min={MIN_PERSONAL_RATING}
          max={MAX_PERSONAL_RATING}
          step={PERSONAL_RATING_STEP}
        />
        <NumberField label={t.fields.timePlayed} bind:value={values.timePlayed} min={0} step={0.5} unit={t.gameSheet.hoursUnit} />
      </div>
      <TextArea label={t.fields.notes} bind:value={values.notes} />
    {/if}
  {/snippet}

  {#snippet heading(id: string, text: string)}
    <h3 {id} class="flex items-center gap-2 text-xs font-bold tracking-wider text-accent-strong uppercase">
      <span aria-hidden="true" class="h-4 w-1 rounded-full bg-accent"></span>
      {text}
    </h3>
  {/snippet}

  <Modal bind:open title={game === null ? t.gameSheet.addTitle : t.gameSheet.editTitle(game.title)} size="xl" {onclose}>

    <form
      class="flex flex-col gap-6"
      onsubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <section class="flex flex-col gap-4">
        <div>
          <GameBanner url={values.bannerUrl === '' ? null : values.bannerUrl} title={values.title} class="h-40 w-full" />
          <!-- The cover overlaps the bottom of the banner; the title sits beside it, on its middle -->
          <div class="-mt-9 flex items-center gap-4 px-4">
            <div class="relative shrink-0 rounded border-4 border-panel bg-panel">
              <GameCover url={values.coverUrl === '' ? null : values.coverUrl} title={values.title} class="h-36 w-24" />
            </div>
            <div class="relative min-w-0 flex-1">
              <TextField label={t.fields.title} bind:value={values.title} required />
              <!-- Below the field without moving it: the title stays on the middle of the cover -->
              {#if sameGame !== null}
                <p role="status" class="absolute inset-x-0 top-full mt-1 text-xs text-danger">
                  {t.gameSheet.sameGame(sameGame.game.title, sameGame.by)}
                </p>
              {/if}
            </div>
            <MetascoreTile score={values.metascore} title={values.title} />
          </div>
        </div>
        <div class="grid grid-cols-4 items-start gap-3">
          <Select label={t.fields.list} options={listOptions} value={values.owned ? 'owned' : 'wishlist'} onchange={setList} />
          <Select
            label={t.fields.platform}
            options={platformOptions}
            bind:value={values.platformId}
            noneLabel={t.common.noSelection}
            missing={t.common.notSetYet}
          />
          <div class="flex flex-col gap-1">
            <Select
              label={t.fields.source}
              options={sourceOptions}
              bind:value={values.sourceId}
              noneLabel={t.common.noSelection}
              disabled={!values.owned}
              missing={values.owned ? t.common.notSetYet : undefined}
            />
            {#if !values.owned}
              <p class="text-xs text-ink-muted">{t.gameSheet.sourceNeedsOwned}</p>
            {/if}
          </div>
          <Select
            label={t.fields.status}
            options={statusOptions}
            value={values.status}
            onchange={(value) => {
              if (values !== null && value !== null && isPlayStatus(value)) values.status = value;
            }}
          />
        </div>
      </section>

      <!-- Once the game is finished, the verdict comes right below the banner and the title -->
      {#if finished}
        <section aria-labelledby="verdict-title" class="flex flex-col gap-3 rounded-card border border-accent/30 bg-accent-soft p-3">
          {@render heading('verdict-title', t.gameSheet.sections.verdict)}
          {@render verdict()}
        </section>
      {/if}

      <section aria-labelledby="game-title" class={['grid grid-cols-2 gap-3', SECTION]}>
        <div class="col-span-2">{@render heading('game-title', t.gameSheet.sections.game)}</div>
        <MultiSelect label={t.fields.genres} options={genreOptions} bind:values={values.genreIds} />
        <MultiSelect
          label={t.fields.gameModes}
          options={modeOptions}
          values={values.gameModes}
          onchange={(picked) => {
            if (values !== null) values.gameModes = picked.filter(isGameMode);
          }}
        />
        <div class="col-span-2 grid grid-cols-3 items-start gap-3">
          <Select
            label={t.fields.releaseState}
            options={releaseOptions}
            value={values.releaseState}
            onchange={(value) => {
              if (values !== null && value !== null && isReleaseState(value)) values.releaseState = value;
            }}
          />
          <TextField label={t.fields.releaseDate} type="date" bind:value={values.releaseDate} />
          <NumberField label={t.fields.metascore} bind:value={values.metascore} min={MIN_METASCORE} max={MAX_METASCORE} />
        </div>
      </section>

      <section aria-labelledby="durations-title" class={['flex flex-col gap-3', SECTION]}>
        {@render heading('durations-title', t.gameSheet.sections.durations)}
        <p class="-mt-1 text-xs text-ink-muted">
          {t.gameSheet.durationsHint}
          <!-- The search follows the title as typed; without a title there is nothing to search -->
          {#if values.title.trim() !== ''}
            <ExternalLink href={hltbSearchUrl(values.title)}>{t.gameSheet.searchHltb}</ExternalLink>
          {/if}
        </p>
        <div class="grid grid-cols-3 gap-3">
          <NumberField label={t.fields.hltbMain} bind:value={values.hltbMain} min={0} step={0.5} unit={t.gameSheet.hoursUnit} />
          <NumberField
            label={t.fields.hltbMainExtra}
            bind:value={values.hltbMainExtra}
            min={0}
            step={0.5}
            unit={t.gameSheet.hoursUnit}
          />
          <NumberField
            label={t.fields.hltbCompletionist}
            bind:value={values.hltbCompletionist}
            min={0}
            step={0.5}
            unit={t.gameSheet.hoursUnit}
          />
        </div>
      </section>

      <section aria-labelledby="external-data-title" class={['flex flex-col gap-3', SECTION]}>
        {@render heading('external-data-title', t.gameSheet.sections.externalData)}
        {#if game !== null}
          <div class="flex flex-wrap items-center gap-2">
            <Button disabled={dirty || search.searching !== null} onclick={() => searchMetadata('rawg')}>
              {search.searching === 'rawg' ? t.metadata.searching : t.metadata.searchRawg}
            </Button>
            <Button disabled={dirty || search.searching !== null} onclick={() => searchMetadata('igdb')}>
              {search.searching === 'igdb' ? t.metadata.searching : t.metadata.searchIgdb}
            </Button>
            {#if dirty}
              <p class="text-xs text-ink-muted">{t.metadata.saveFirst}</p>
            {/if}
          </div>
        {/if}
        <div class="grid grid-cols-2 gap-3">
          <NumberField label={t.fields.rawgId} bind:value={values.rawgId} min={1} />
          <NumberField label={t.fields.igdbId} bind:value={values.igdbId} min={1} />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <TextField label={t.fields.coverUrl} type="url" bind:value={values.coverUrl} />
          <TextField label={t.fields.bannerUrl} type="url" bind:value={values.bannerUrl} />
        </div>
        <RawgCredit />
      </section>

      {#if !finished}
        <section aria-labelledby="verdict-title" class={['flex flex-col gap-3', SECTION]}>
          {@render heading('verdict-title', t.gameSheet.sections.verdict)}
          {@render verdict()}
        </section>
      {/if}
      <!-- Enter in a field saves, as the Save button does -->
      <button type="submit" hidden aria-hidden="true" tabindex="-1"></button>
    </form>

    {#snippet footer()}
      {#if game !== null}
        <div class="mr-auto">
          <Button variant="danger" onclick={() => (confirmDelete = true)}>{t.gameSheet.delete}</Button>
        </div>
      {/if}
      {#if values !== null && !isComplete(values)}
        <p class="self-center text-xs text-ink-muted">{t.gameSheet.required}</p>
      {/if}
      <Button onclick={() => (open = false)}>{t.common.cancel}</Button>
      <Button variant="primary" disabled={saving || values === null || !isComplete(values) || sameGame !== null} onclick={save}>
        {t.common.save}
      </Button>
    {/snippet}
  </Modal>

  {#if game !== null}
    <ConfirmDialog
      bind:open={confirmDelete}
      title={t.gameSheet.deleteConfirm.title}
      message={t.gameSheet.deleteConfirm.message(game.title)}
      confirmLabel={t.gameSheet.deleteConfirm.confirm}
      danger
      onconfirm={remove}
    />
    {#if review !== null}
      <MetadataReview game={game} candidate={review} onapply={applyMetadata} oncancel={() => (review = null)} />
    {/if}
  {/if}
  <CandidatePicker {search} />
{/if}
