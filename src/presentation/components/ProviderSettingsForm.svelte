<!--
  ProviderSettingsForm
  The access keys of RAWG and IGDB, saved together, and a Test button per API that shows its
  result. The test uses the saved keys: it is disabled while the form has unsaved changes.
-->
<script lang="ts">
  import type { MetadataProviderId } from '../../domain/types/GameMetadata';
  import { t } from '$presentation/i18n/locale';
  import { RAWG_API_KEY_PAGE, TWITCH_CONSOLE } from '$presentation/links';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Button from './Button.svelte';
  import ExternalLink from './ExternalLink.svelte';
  import TextField from './TextField.svelte';

  const { providerSettings, dataFolder } = getAppState();
  const { draft } = providerSettings;

  async function save(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    await providerSettings.save();
  }
</script>

{#snippet testButton(provider: MetadataProviderId)}
  {@const test = providerSettings.tests[provider]}
  {@const name = t.providers[provider]}
  <div class="flex flex-col gap-1">
    <div>
      <Button disabled={providerSettings.dirty || test === 'testing'} onclick={() => providerSettings.test(provider)}>
        {test === 'testing' ? t.settings.api.testing : t.settings.api.test(name)}
      </Button>
    </div>
    {#if test !== null && test !== 'testing'}
      <p
        role="status"
        aria-label={t.settings.api.test(name)}
        data-status={test.status}
        class={['text-sm', test.status === 'ok' ? 'text-success' : 'text-danger']}
      >
        {t.settings.api.result[test.status](name)}
        {#if test.message !== null}<span class="block text-xs text-ink-muted">{test.message}</span>{/if}
      </p>
    {/if}
  </div>
{/snippet}

<form class="flex flex-col gap-4" onsubmit={save}>
  <p class="text-sm text-ink-muted">{t.settings.api.intro}</p>
  <div class="flex flex-col gap-2 rounded-card border border-line bg-panel p-3">
    <h3 class="text-base font-semibold">{t.providers.rawg}</h3>
    <TextField label={t.settings.api.rawgKey} bind:value={draft.rawgApiKey} disabled={!providerSettings.loaded} />
    <p class="text-xs"><ExternalLink href={RAWG_API_KEY_PAGE}>{t.settings.api.getRawgKey}</ExternalLink></p>
    {@render testButton('rawg')}
  </div>
  <div class="flex flex-col gap-2 rounded-card border border-line bg-panel p-3">
    <h3 class="text-base font-semibold">{t.providers.igdb}</h3>
    <TextField label={t.settings.api.igdbClientId} bind:value={draft.igdbClientId} disabled={!providerSettings.loaded} />
    <TextField
      label={t.settings.api.igdbClientSecret}
      bind:value={draft.igdbClientSecret}
      disabled={!providerSettings.loaded}
    />
    <p class="text-xs text-ink-muted">
      {t.settings.api.igdbHint}
      <ExternalLink href={TWITCH_CONSOLE}>{t.settings.api.twitchConsole}</ExternalLink>
    </p>
    {@render testButton('igdb')}
  </div>
  {#if providerSettings.dirty}
    <p class="text-xs text-ink-muted">{t.settings.api.saveFirst}</p>
  {/if}
  <p class="text-xs text-ink-muted">{t.settings.api.storage(dataFolder)}</p>
  <div>
    <Button type="submit" variant="primary" disabled={!providerSettings.dirty}>{t.common.save}</Button>
  </div>
</form>
