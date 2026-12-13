<!--
  BackupsPanel
  The "Data" section of the settings: export to a file, import a file after a warning, and the
  automatic backups with their date, number of games and size, each one restorable after a
  confirmation. Import and restore replace the whole library, after an automatic backup.
-->
<script lang="ts">
  import type { AutoBackupSummary } from '../../application/use-cases/listAutoBackups.useCase';
  import { formatDateTime, formatFileSize } from '$presentation/format/backup';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Button from './Button.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';

  const { backups } = getAppState();

  let confirmingImport = $state(false);
  /** The automatic backup the user asked to restore, waiting for the confirmation */
  let restoring = $state.raw<AutoBackupSummary | null>(null);
  let confirmingRestore = $state(false);

  function askRestore(backup: AutoBackupSummary): void {
    restoring = backup;
    confirmingRestore = true;
  }
</script>

<div class="flex flex-col gap-4">
  <div class="grid gap-3 md:grid-cols-2">
    <div class="flex flex-col items-start gap-1 rounded-card border border-line bg-panel p-3">
      <Button onclick={() => backups.exportLibrary()} disabled={backups.busy}>{t.settings.data.export}</Button>
      <p class="text-xs text-ink-muted">{t.settings.data.exportHint}</p>
    </div>
    <div class="flex flex-col items-start gap-1 rounded-card border border-line bg-panel p-3">
      <Button onclick={() => (confirmingImport = true)} disabled={backups.busy}>{t.settings.data.import}</Button>
      <p class="text-xs text-ink-muted">{t.settings.data.importHint}</p>
    </div>
  </div>

  <div class="flex flex-col gap-2">
    <h3 class="text-base font-semibold">{t.settings.data.autoBackups}</h3>
    <p class="text-xs text-ink-muted">{t.settings.data.autoBackupsIntro}</p>
    {#if backups.autoBackups !== null && backups.autoBackups.length === 0}
      <p class="text-sm text-ink-muted">{t.settings.data.noAutoBackup}</p>
    {:else if backups.autoBackups !== null}
      <table aria-label={t.settings.data.autoBackups} class="w-full border-collapse text-sm">
        <thead>
          <tr class="border-b border-line text-left text-ink-muted">
            <th class="py-1 pr-3 font-medium">{t.settings.data.columns.date}</th>
            <th class="py-1 pr-3 font-medium">{t.settings.data.columns.games}</th>
            <th class="py-1 pr-3 font-medium">{t.settings.data.columns.size}</th>
            <th class="py-1 font-medium"><span class="sr-only">{t.settings.data.columns.action}</span></th>
          </tr>
        </thead>
        <tbody>
          {#each backups.autoBackups as backup (backup.name)}
            {@const date = formatDateTime(backup.createdAt)}
            <tr class="border-b border-line">
              <td class="py-1 pr-3">{date}</td>
              <td class="py-1 pr-3">
                {#if backup.problem === null}{backup.gameCount}{:else}<span class="text-danger"
                    >{t.settings.data.unreadable(backup.problem)}</span
                  >{/if}
              </td>
              <td class="py-1 pr-3">{formatFileSize(backup.sizeBytes)}</td>
              <td class="py-1 text-right">
                <Button
                  aria-label={t.settings.data.restoreAction(date)}
                  disabled={backup.problem !== null || backups.busy}
                  onclick={() => askRestore(backup)}
                >
                  {t.settings.data.restore}
                </Button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</div>

<ConfirmDialog
  bind:open={confirmingImport}
  title={t.settings.data.importConfirm.title}
  message={t.settings.data.importConfirm.message}
  confirmLabel={t.settings.data.importConfirm.confirm}
  danger
  onconfirm={() => void backups.importLibrary()}
/>
<ConfirmDialog
  bind:open={confirmingRestore}
  title={t.settings.data.restoreConfirm.title}
  message={t.settings.data.restoreConfirm.message(restoring === null ? '' : formatDateTime(restoring.createdAt))}
  confirmLabel={t.settings.data.restoreConfirm.confirm}
  danger
  onconfirm={() => {
    if (restoring !== null) void backups.restore(restoring.name);
  }}
/>
