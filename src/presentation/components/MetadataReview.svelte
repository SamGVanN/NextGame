<!--
  MetadataReview
  What a chosen result would bring to a stored game. Empty fields are filled; a filled field is
  replaced only if the user ticks it. The rule itself is applied by applyMetadata.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
  import { metadataRows, type MetadataField } from '$presentation/forms/metadataReview';
  import { t } from '$presentation/i18n/locale';
  import Button from './Button.svelte';
  import Checkbox from './Checkbox.svelte';
  import Modal from './Modal.svelte';
  import RawgCredit from './RawgCredit.svelte';

  interface Props {
    game: Game;
    candidate: MetadataCandidate;
    /** Receives the filled fields the user ticked to replace */
    onapply: (replace: MetadataField[]) => void;
    oncancel: () => void;
  }

  let { game, candidate, onapply, oncancel }: Props = $props();

  let open = $state(true);
  let replace = $state<MetadataField[]>([]);
  let applying = false;

  const rows = $derived(metadataRows(game, candidate, t));
  const bringsSomething = $derived(rows.some((row) => row.kind !== 'same'));

  function toggle(field: MetadataField, checked: boolean): void {
    replace = checked ? [...replace, field] : replace.filter((ticked) => ticked !== field);
  }

  function apply(): void {
    applying = true;
    open = false;
    onapply(replace);
  }

  function handleClose(): void {
    if (!applying) oncancel();
  }
</script>

<Modal bind:open title={t.metadata.reviewTitle(t.providers[candidate.provider], candidate.title)} size="lg" onclose={handleClose}>
  {#if bringsSomething}
    <p class="mb-3 text-sm text-ink-muted">{t.metadata.reviewIntro}</p>
    <table class="w-full text-sm">
      <thead>
        <tr class="border-b border-line text-left text-ink-muted">
          <th class="py-1 pr-2 font-medium">{t.metadata.columns.field}</th>
          <th class="py-1 pr-2 font-medium">{t.metadata.columns.current}</th>
          <th class="py-1 pr-2 font-medium">{t.metadata.columns.proposed}</th>
          <th class="py-1 font-medium">{t.metadata.columns.action}</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.field)}
          <tr class="border-b border-line align-top">
            <th scope="row" class="py-1.5 pr-2 text-left font-medium">{t.fields[row.field]}</th>
            <td class="max-w-48 py-1.5 pr-2 break-all text-ink-muted">{row.current ?? t.common.notSet}</td>
            <td class="max-w-48 py-1.5 pr-2 break-all">{row.proposed}</td>
            <td class="py-1.5" data-field={row.field}>
              {#if row.kind === 'replace'}
                <Checkbox
                  label={t.metadata.replace}
                  checked={replace.includes(row.field)}
                  onchange={(checked) => toggle(row.field, checked)}
                />
              {:else}
                <span class="text-ink-muted">{row.kind === 'fill' ? t.metadata.fill : t.metadata.same}</span>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p class="text-sm">{t.metadata.nothingNew}</p>
  {/if}
  {#snippet footer()}
    {#if candidate.provider === 'rawg'}
      <div class="mr-auto self-center"><RawgCredit /></div>
    {/if}
    <Button onclick={() => (open = false)}>{t.common.cancel}</Button>
    {#if bringsSomething}
      <Button variant="primary" onclick={apply}>{t.metadata.apply}</Button>
    {/if}
  {/snippet}
</Modal>
