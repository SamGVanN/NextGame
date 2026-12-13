<!--
  NavBar
  The navigation between the three pages; the current one is highlighted.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';

  let { currentPath }: { currentPath: string } = $props();

  /** section: the path prefix of the sub-pages of the page (Lists is at "/", its sub-pages under "/lists") */
  const LINKS = [
    { href: '/', label: t.nav.lists, section: '/lists' },
    { href: '/ranking', label: t.nav.ranking, section: '/ranking' },
    { href: '/settings', label: t.nav.settings, section: '/settings' },
  ];

  /** Tells whether a link leads to the current page or one of its sub-pages */
  function isCurrent(link: (typeof LINKS)[number]): boolean {
    return currentPath === link.href || currentPath === link.section || currentPath.startsWith(`${link.section}/`);
  }
</script>

<nav aria-label={t.nav.label} class="flex items-center gap-6 border-b border-line bg-panel px-6">
  <span class="py-3 text-lg font-bold text-accent">{t.app.name}</span>
  <ul class="flex gap-1">
    {#each LINKS as link (link.href)}
      <li>
        <a
          href={link.href}
          aria-current={isCurrent(link) ? 'page' : undefined}
          class={[
            'block border-b-2 px-3 py-3 text-sm font-medium',
            isCurrent(link)
              ? 'border-accent text-accent'
              : 'border-transparent text-ink-muted hover:text-ink',
          ]}
        >
          {link.label}
        </a>
      </li>
    {/each}
  </ul>
</nav>
