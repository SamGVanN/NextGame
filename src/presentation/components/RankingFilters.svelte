<!--
  RankingFilters
  The criteria of the ranking view: a search in the titles, owned games only, platform, source,
  status, release, game mode, genre and Metascore bounds. The filtering itself is the
  filterGames use case.
-->
<script lang="ts">
  import { GAME_MODES, isGameMode } from '../../domain/value-objects/GameMode';
  import { PLAY_STATUSES, isPlayStatus } from '../../domain/value-objects/PlayStatus';
  import { RELEASE_STATES, isReleaseState } from '../../domain/value-objects/ReleaseState';
  import { MAX_METASCORE, MIN_METASCORE } from '../../domain/constants';
  import { enumOptions, filterEntries, referenceOptions } from '$presentation/forms/options';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Button from './Button.svelte';
  import Checkbox from './Checkbox.svelte';
  import MultiSelect from './MultiSelect.svelte';
  import NumberField from './NumberField.svelte';
  import TextField from './TextField.svelte';

  const { filters, games, referenceLists } = getAppState();

  /** Stands for "no source" (the wish list) in the source choices, and "no platform" in the platform ones */
  const NO_SOURCE = '';
  const NO_PLATFORM = '';

  // Archived entries are offered as long as a game uses them
  const used = $derived(
    new Set(
      games.all.flatMap((game) => [game.platformId, game.sourceId, ...game.genreIds].filter((id) => id !== null))
    )
  );
  const platformOptions = $derived([
    { value: NO_PLATFORM, label: t.ranking.filters.noPlatform },
    ...referenceOptions(filterEntries(referenceLists.entries.platforms, used), t),
  ]);
  const genreOptions = $derived(referenceOptions(filterEntries(referenceLists.entries.genres, used), t));
  const sourceOptions = $derived([
    { value: NO_SOURCE, label: t.ranking.filters.noSource },
    ...referenceOptions(filterEntries(referenceLists.entries.sources, used), t),
  ]);
  const statusOptions = enumOptions(PLAY_STATUSES, t.playStatus);
  const releaseOptions = enumOptions(RELEASE_STATES, t.releaseState);
  const modeOptions = enumOptions(GAME_MODES, t.gameMode);

  const criteria = $derived(filters.criteria);
  const sourceValues = $derived((criteria.sourceIds ?? []).map((id) => id ?? NO_SOURCE));
  const platformValues = $derived((criteria.platformIds ?? []).map((id) => id ?? NO_PLATFORM));
</script>

<section aria-label={t.ranking.filters.label} class="mb-4 flex flex-col gap-3 rounded-card border border-line bg-panel p-3">
  <div class="flex items-end gap-3">
    <div class="flex-1">
      <TextField
        label={t.ranking.filters.search}
        type="search"
        value={criteria.title ?? ''}
        oninput={(title) => filters.set({ title })}
      />
    </div>
    <div class="flex h-9 items-center">
      <Checkbox
        label={t.ranking.filters.ownedOnly}
        checked={criteria.ownedOnly ?? false}
        onchange={(ownedOnly) => filters.set({ ownedOnly })}
      />
    </div>
    <Button variant="ghost" disabled={!filters.isActive} onclick={() => filters.reset()}>{t.ranking.filters.reset}</Button>
  </div>
  <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
    <MultiSelect
      label={t.fields.platform}
      options={platformOptions}
      values={platformValues}
      onchange={(values) => filters.set({ platformIds: values.map((id) => (id === NO_PLATFORM ? null : id)) })}
    />
    <MultiSelect
      label={t.fields.source}
      options={sourceOptions}
      values={sourceValues}
      onchange={(values) => filters.set({ sourceIds: values.map((id) => (id === NO_SOURCE ? null : id)) })}
    />
    <MultiSelect
      label={t.fields.status}
      options={statusOptions}
      values={criteria.statuses ?? []}
      onchange={(values) => filters.set({ statuses: values.filter(isPlayStatus) })}
    />
    <MultiSelect
      label={t.fields.releaseState}
      options={releaseOptions}
      values={criteria.releaseStates ?? []}
      onchange={(values) => filters.set({ releaseStates: values.filter(isReleaseState) })}
    />
    <MultiSelect
      label={t.fields.gameModes}
      options={modeOptions}
      values={criteria.gameModes ?? []}
      onchange={(values) => filters.set({ gameModes: values.filter(isGameMode) })}
    />
    <MultiSelect
      label={t.fields.genres}
      options={genreOptions}
      values={criteria.genreIds ?? []}
      onchange={(genreIds) => filters.set({ genreIds })}
    />
    <NumberField
      label={t.ranking.filters.metascoreMin}
      value={criteria.metascoreMin ?? null}
      min={MIN_METASCORE}
      max={MAX_METASCORE}
      onchange={(metascoreMin) => filters.set({ metascoreMin })}
    />
    <NumberField
      label={t.ranking.filters.metascoreMax}
      value={criteria.metascoreMax ?? null}
      min={MIN_METASCORE}
      max={MAX_METASCORE}
      onchange={(metascoreMax) => filters.set({ metascoreMax })}
    />
  </div>
</section>
