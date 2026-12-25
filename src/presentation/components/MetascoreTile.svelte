<!--
  MetascoreTile
  The Metascore of a game, beside its title in the sheet: a large field, coloured as Metacritic
  shows the score, where the Metascore is typed. Below it, a link opens in the browser the
  Metacritic search for the title, where the reviews behind the score are; a failure is shown in a
  toast. Without a title there is nothing to search: no link. A value out of range, typed but not
  saved yet, is not coloured: the use cases refuse it.
-->
<script lang="ts">
  import { MAX_METASCORE, MIN_METASCORE } from '../../domain/constants';
  import { metascoreTone } from '$presentation/format/metascore';
  import { t } from '$presentation/i18n/locale';
  import { metacriticSearchUrl } from '$presentation/links';
  import ExternalLink from './ExternalLink.svelte';

  interface Props {
    /** The Metascore as typed in the sheet; bindable */
    score: number | null;
    /** The title as typed in the sheet */
    title: string;
  }

  let { score = $bindable(), title }: Props = $props();

  const id = $props.id();

  const TONES = {
    none: 'border border-line bg-panel text-ink',
    success: 'border border-success bg-success text-white',
    warning: 'border border-warning bg-warning text-white',
    danger: 'border border-danger bg-danger text-white',
  } as const;

  const valid = $derived(score !== null && Number.isInteger(score) && score >= MIN_METASCORE && score <= MAX_METASCORE);
  const tone = $derived(valid && score !== null ? metascoreTone(score) : 'none');
  const href = $derived(title.trim() === '' ? null : metacriticSearchUrl(title));

  function handleInput(event: Event & { currentTarget: HTMLInputElement }): void {
    const read = event.currentTarget.valueAsNumber;
    score = Number.isFinite(read) ? read : null;
  }
</script>

<div class="flex shrink-0 flex-col items-center gap-0.5">
  <input
    {id}
    type="number"
    min={MIN_METASCORE}
    max={MAX_METASCORE}
    step="1"
    inputmode="numeric"
    placeholder={t.common.notSet}
    value={score ?? ''}
    oninput={handleInput}
    data-testid="metascore-tile"
    data-tone={tone}
    class={[
      'h-14 w-16 rounded-lg text-center text-2xl font-bold tabular-nums shadow-sm placeholder:text-ink-muted',
      // No spin buttons: the tile shows the score, typed with the keyboard
      '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
      TONES[tone],
    ]}
  />
  <label for={id} class="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">{t.fields.metascore}</label>
  {#if href !== null}
    <span class="text-xs"><ExternalLink {href}>{t.gameSheet.searchMetacritic}</ExternalLink></span>
  {/if}
</div>
