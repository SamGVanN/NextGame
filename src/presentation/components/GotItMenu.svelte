<!--
  GotItMenu
  The « Got it » button of a wish-list card: it opens a menu of the active sources, then « No
  source yet ». A choice moves the game to the owned games with this source; Escape or a click
  elsewhere closes the menu and changes nothing.
-->
<script lang="ts">
  import type { Option } from '$presentation/forms/options';
  import { t } from '$presentation/i18n/locale';
  import MenuButton from './MenuButton.svelte';

  interface Props {
    /** The title of the game, for the labels */
    title: string;
    /** The active sources, in display order */
    sources: readonly Option[];
    /** Called with the chosen source, or null for « No source yet » */
    onchoose: (sourceId: string | null) => void;
  }

  let { title, sources, onchoose }: Props = $props();

  const items = $derived([
    ...sources.map((source): { value: string | null; label: string } => ({ value: source.value, label: source.label })),
    { value: null, label: t.lists.noSourceYet, separated: true },
  ]);
</script>

<MenuButton
  label={t.lists.gotIt}
  buttonLabel={t.lists.gotItAction(title)}
  menuLabel={t.lists.gotItMenu(title)}
  {items}
  {onchoose}
/>
