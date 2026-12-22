<!--
  UpdatesPanel
  In the About section of Settings: looks for a newer version among the GitHub releases, installs
  it after a confirmation, and the choice of looking for one at each start (plan 13).
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';
  import { RELEASES_PAGE, releaseNotesUrl } from '$presentation/links';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Button from './Button.svelte';
  import Checkbox from './Checkbox.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import ErrorMessage from './ErrorMessage.svelte';
  import ExternalLink from './ExternalLink.svelte';

  const { updates, version } = getAppState();
  const text = t.settings.updates;

  let confirming = $state(false);

  /** The version that can be installed, from the last search */
  const installable = $derived(
    updates.status.state === 'available' || updates.status.state === 'failed' ? updates.status.update : null
  );

  /** The download in percent, null when its size is unknown */
  function percent(downloaded: number, total: number | null): number | null {
    return total === null || total === 0 ? null : Math.min(100, Math.round((downloaded / total) * 100));
  }
</script>

<div class="mt-3 flex flex-col gap-3">
  <Checkbox
    label={text.checkAtStartup}
    checked={updates.checkAtStartup}
    disabled={!updates.loaded}
    onchange={(checked) => void updates.setCheckAtStartup(checked)}
  />

  <div>
    <Button disabled={updates.busy} onclick={() => void updates.check()}>
      {updates.status.state === 'checking' ? text.checking : text.check}
    </Button>
  </div>

  <div role="status" class="flex flex-col gap-2">
    {#if updates.status.state === 'upToDate'}
      <p>{text.upToDate(version)}</p>
    {:else if updates.status.state === 'available'}
      <p class="font-medium">{text.available(updates.status.update.version)}</p>
    {:else if updates.status.state === 'installing'}
      {@const { progress } = updates.status}
      {#if progress !== null && progress.total !== null && progress.downloaded >= progress.total}
        <p>{text.installing(updates.status.version)}</p>
      {:else}
        <p>{text.downloading(updates.status.version, progress === null ? null : percent(progress.downloaded, progress.total))}</p>
      {/if}
    {:else if updates.status.state === 'restarting'}
      <p>{text.installing(updates.status.version)}</p>
    {:else if updates.status.state === 'failed'}
      <ErrorMessage message={updates.status.error.message} action={updates.status.error.action} detail={updates.status.error.detail}>
        <ExternalLink href={RELEASES_PAGE}>{text.releasesPage}</ExternalLink>
      </ErrorMessage>
    {/if}
  </div>

  {#if installable !== null && !updates.busy}
    <div class="flex flex-wrap items-center gap-3">
      <Button variant="primary" onclick={() => (confirming = true)}>{text.install}</Button>
      <ExternalLink href={releaseNotesUrl(installable.version)}>{text.whatsNew}</ExternalLink>
    </div>
    <ConfirmDialog
      bind:open={confirming}
      title={text.installConfirm.title(installable.version)}
      message={text.installConfirm.message(installable.version)}
      confirmLabel={text.installConfirm.confirm}
      onconfirm={() => void updates.install()}
    />
  {/if}
</div>
