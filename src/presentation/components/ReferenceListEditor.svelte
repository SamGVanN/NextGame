<!--
  ReferenceListEditor
  One list of values (platforms, sources or genres) in the settings: add, rename, archive,
  unarchive, and drag the active values to reorder them. The archived values are shown apart.
  There is deliberately no way to delete a value: it is archived.
-->
<script lang="ts">
  import type { ReferenceListName } from '../../application/dependencies';
  import type { ReferenceItem } from '../../domain/entities/ReferenceItem';
  import { sortable } from '$presentation/dnd/sortable';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import Button from './Button.svelte';
  import TextField from './TextField.svelte';

  let { list }: { list: ReferenceListName } = $props();

  const { referenceLists, notifications } = getAppState();

  const name = $derived(t.settings.lists.names[list]);
  const active = $derived(referenceLists.active(list));
  const archived = $derived(referenceLists.archived(list));
  const headingId = $props.id();

  let newLabel = $state('');
  /** The value being renamed, and the name typed */
  let renaming = $state<{ id: string; label: string } | null>(null);

  async function add(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const added = await referenceLists.add(list, newLabel);
    if (added.ok) {
      newLabel = '';
      notifications.success(t.settings.lists.added(added.value.label));
    }
  }

  async function rename(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (renaming === null) return;
    const renamed = await referenceLists.rename(list, renaming.id, renaming.label);
    if (renamed.ok) {
      renaming = null;
      notifications.success(t.settings.lists.renamed(renamed.value.label));
    }
  }

  async function archive(item: ReferenceItem): Promise<void> {
    const done = await referenceLists.archive(list, item.id);
    if (done.ok) notifications.success(t.settings.lists.archivedDone(item.label));
  }

  async function unarchive(item: ReferenceItem): Promise<void> {
    const done = await referenceLists.unarchive(list, item.id);
    if (done.ok) notifications.success(t.settings.lists.unarchivedDone(item.label));
  }
</script>

<section aria-labelledby={headingId} class="flex min-w-0 flex-1 flex-col gap-2 rounded-card border border-line bg-panel p-3">
  <h3 id={headingId} class="text-base font-semibold">{name}</h3>
  {#if active.length === 0}
    <p class="text-sm text-ink-muted">{t.settings.lists.empty}</p>
  {/if}
  <ol
    aria-label={name}
    class="flex flex-col gap-1"
    {@attach sortable({ group: `settings-${list}`, onmove: (id, newIndex) => void referenceLists.move(list, id, newIndex) })}
  >
    {#each active as item (item.id)}
      <li data-id={item.id} class="flex cursor-grab items-center gap-2 rounded-card border border-line bg-surface px-2 py-1">
        {#if renaming?.id === item.id}
          <form class="flex flex-1 items-end gap-2" onsubmit={rename}>
            <div class="flex-1">
              <TextField label={t.settings.lists.renameLabel(item.label)} bind:value={renaming.label} />
            </div>
            <Button type="submit" variant="primary">{t.common.save}</Button>
            <Button onclick={() => (renaming = null)}>{t.common.cancel}</Button>
          </form>
        {:else}
          <span class="flex-1 text-sm">{item.label}</span>
          <Button
            variant="ghost"
            aria-label={t.settings.lists.renameAction(item.label)}
            onclick={() => (renaming = { id: item.id, label: item.label })}
          >
            {t.settings.lists.rename}
          </Button>
          <Button variant="ghost" aria-label={t.settings.lists.archiveAction(item.label)} onclick={() => archive(item)}>
            {t.settings.lists.archive}
          </Button>
        {/if}
      </li>
    {/each}
  </ol>
  <p class="text-xs text-ink-muted">{t.settings.lists.dragHint}</p>
  <form class="flex items-end gap-2" onsubmit={add}>
    <div class="flex-1"><TextField label={t.settings.lists.newValue(name)} bind:value={newLabel} /></div>
    <Button type="submit" disabled={newLabel.trim() === ''}>{t.settings.lists.add}</Button>
  </form>
  {#if archived.length > 0}
    <details class="mt-1">
      <summary class="cursor-pointer text-sm text-ink-muted">{t.settings.lists.archivedTitle(name, archived.length)}</summary>
      <ul aria-label={t.settings.lists.archivedTitle(name, archived.length)} class="mt-2 flex flex-col gap-1">
        {#each archived as item (item.id)}
          <li class="flex items-center gap-2 px-2 py-1">
            <span class="flex-1 text-sm text-ink-muted">{item.label}</span>
            <Button variant="ghost" aria-label={t.settings.lists.unarchiveAction(item.label)} onclick={() => unarchive(item)}>
              {t.settings.lists.unarchive}
            </Button>
          </li>
        {/each}
      </ul>
    </details>
  {/if}
</section>
