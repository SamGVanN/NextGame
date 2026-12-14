<!--
  MissingMarks
  The discreet marks of a card whose platform, or source for an owned game, is still to fill in.
  Nothing when the game is complete.
-->
<script lang="ts">
  import type { Game } from '../../domain/entities/Game';
  import { missingFields } from '$presentation/format/missing';
  import { t } from '$presentation/i18n/locale';
  import Badge from './Badge.svelte';

  let { game }: { game: Pick<Game, 'owned' | 'platformId' | 'sourceId'> } = $props();

  const missing = $derived(missingFields(game));
</script>

{#each missing as field (field)}
  <Badge tone="warning">{t.lists.missing[field]}</Badge>
{/each}
