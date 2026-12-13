<!--
  AddGameDialog
  First step of the addition of a game: its title, searched on RAWG or kept as typed. The sheet of
  the new game then opens, filled with the result the search or the user picked.
-->
<script lang="ts">
  import type { MetadataCandidate } from '../../domain/types/MetadataCandidate';
  import { formFromCandidate, newGameForm, type GameFormValues } from '$presentation/forms/gameForm';
  import { t } from '$presentation/i18n/locale';
  import { getAppState } from '$presentation/stores/appState.svelte';
  import { createMetadataSearch } from '$presentation/stores/metadataSearch.svelte';
  import Button from './Button.svelte';
  import CandidatePicker from './CandidatePicker.svelte';
  import Modal from './Modal.svelte';
  import RawgCredit from './RawgCredit.svelte';
  import TextField from './TextField.svelte';

  interface Props {
    /** The list the game goes to, changeable in its sheet */
    owned: boolean;
    /** Receives the fields of the new game, for its sheet */
    oncontinue: (values: GameFormValues) => void;
    oncancel: () => void;
  }

  let { owned, oncontinue, oncancel }: Props = $props();

  const { useCases, notifications } = getAppState();
  const search = createMetadataSearch({ useCases, notifications, t });

  let open = $state(true);
  let title = $state('');
  let next: GameFormValues | null = null;

  const empty = $derived(title.trim() === '');

  function continueWith(values: GameFormValues): void {
    next = values;
    open = false;
  }

  function searchRawg(): void {
    void search.search('rawg', title, (candidate: MetadataCandidate) =>
      continueWith(formFromCandidate(newGameForm(owned, title.trim()), candidate))
    );
  }

  function handleClose(): void {
    if (next === null) oncancel();
    else oncontinue(next);
  }
</script>

<Modal bind:open title={t.lists.addGame} onclose={handleClose}>
  <form
    class="flex flex-col gap-3"
    onsubmit={(event) => {
      event.preventDefault();
      if (!empty) searchRawg();
    }}
  >
    <p class="text-sm text-ink-muted">{t.addGame.intro}</p>
    <TextField label={t.fields.title} bind:value={title} required />
    <RawgCredit />
  </form>
  {#snippet footer()}
    <Button onclick={() => (open = false)}>{t.common.cancel}</Button>
    <Button disabled={empty} onclick={() => continueWith(newGameForm(owned, title.trim()))}>{t.addGame.byHand}</Button>
    <Button variant="primary" disabled={empty || search.searching !== null} onclick={searchRawg}>
      {search.searching === null ? t.addGame.search : t.metadata.searching}
    </Button>
  {/snippet}
</Modal>
<CandidatePicker {search} />
