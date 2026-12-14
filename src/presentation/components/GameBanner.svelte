<!--
  GameBanner
  The banner of a game, in landscape, across the top of its sheet. Without banner, or when the
  image cannot be loaded (offline), a plain band takes its place.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';

  interface Props {
    url: string | null;
    title: string;
    /** Classes giving the size of the banner */
    class?: string;
  }

  let { url, title, class: className = 'h-40 w-full' }: Props = $props();

  // The URL that failed to load; another URL is tried again
  let failedUrl = $state<string | null>(null);
  const shown = $derived(url !== null && url !== '' && url !== failedUrl ? url : null);
</script>

{#if shown !== null}
  <img
    src={shown}
    alt={t.lists.bannerAlt(title)}
    loading="lazy"
    onerror={() => (failedUrl = shown)}
    class={['rounded-card object-cover', className]}
  />
{:else}
  <div data-testid="banner-placeholder" aria-hidden="true" class={['rounded-card bg-accent-soft', className]}></div>
{/if}
