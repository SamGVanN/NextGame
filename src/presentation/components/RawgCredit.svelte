<!--
  RawgCredit
  "Data from RAWG": the active hyperlink RAWG asks for wherever its data is shown. The page opens
  in the browser; a failure is shown in a toast.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';
  import { RAWG_HOME } from '$presentation/links';
  import { getAppState } from '$presentation/stores/appState.svelte';

  const { links, notifications } = getAppState();

  function open(event: MouseEvent): void {
    // The window does not open links: the browser does, through the opener
    event.preventDefault();
    void notifications.attempt(() => links.open(RAWG_HOME));
  }
</script>

<p class="text-xs text-ink-muted">
  {t.metadata.dataFrom}
  <a href={RAWG_HOME} onclick={open} class="font-medium text-accent underline hover:text-accent-strong">
    {t.providers.rawg}
  </a>
</p>
