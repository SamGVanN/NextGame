<!--
  SettingsPage
  The "Settings" page: what is set once. The access to the APIs, the data (export, import,
  automatic backups) and the version of the application. The lists of values have their own
  page, reached from Lists (ValuesPage).
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import BackupsPanel from '$presentation/components/BackupsPanel.svelte';
  import PageHeader from '$presentation/components/PageHeader.svelte';
  import ProviderSettingsForm from '$presentation/components/ProviderSettingsForm.svelte';
  import RawgCredit from '$presentation/components/RawgCredit.svelte';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';

  const { providerSettings, backups, version } = getAppState();

  onMount(() => {
    // Failures are shown as toasts by the stores
    void providerSettings.load();
    void backups.refresh();
  });
</script>

{#snippet section(id: string, title: string)}
  <h2 id={id} class="mb-3 text-lg font-semibold">{title}</h2>
{/snippet}

<PageHeader title={t.pages.settings.title} intro={t.pages.settings.intro} />

<div class="flex max-w-5xl flex-col gap-8">
  <section aria-labelledby="settings-api">
    {@render section('settings-api', t.settings.sections.api)}
    <ProviderSettingsForm />
  </section>

  <section aria-labelledby="settings-data">
    {@render section('settings-data', t.settings.sections.data)}
    <BackupsPanel />
  </section>

  <section aria-labelledby="settings-about">
    {@render section('settings-about', t.settings.sections.about)}
    <div class="flex flex-col gap-1 text-sm">
      <p>{t.settings.about.intro}</p>
      <p>{t.settings.about.version(version)}</p>
      <RawgCredit />
    </div>
  </section>
</div>
