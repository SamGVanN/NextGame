<!--
  GameCover
  The cover of a game, or its initial when it has none or the image cannot be loaded (offline).
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';

  interface Props {
    url: string | null;
    title: string;
    /** Classes giving the size of the cover */
    class?: string;
    /**
     * cover: the image fills the box, cropped (small thumbnails); contain: the whole image shows,
     * landscape (RAWG) or portrait (IGDB), on a plain background
     */
    fit?: 'cover' | 'contain';
  }

  let { url, title, class: className = 'h-16 w-12', fit = 'cover' }: Props = $props();

  // The URL that failed to load; another URL is tried again
  let failedUrl = $state<string | null>(null);
  const shown = $derived(url !== null && url !== '' && url !== failedUrl ? url : null);
</script>

{#if shown !== null}
  <img
    src={shown}
    alt={t.lists.coverAlt(title)}
    loading="lazy"
    onerror={() => (failedUrl = shown)}
    data-fit={fit}
    class={['shrink-0 rounded', fit === 'cover' ? 'object-cover' : 'bg-surface object-contain', className]}
  />
{:else}
  <div
    role="img"
    aria-label={t.lists.coverAlt(title)}
    class={['flex shrink-0 items-center justify-center rounded bg-accent-soft font-semibold text-accent-strong', className]}
  >
    {title.trim().charAt(0).toUpperCase()}
  </div>
{/if}
