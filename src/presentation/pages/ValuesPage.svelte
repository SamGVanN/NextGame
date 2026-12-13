<!--
  ValuesPage
  The values offered in the game sheets and the filters: platforms, sources and genres. Reached
  from the Lists page, where they are used; a value is added, renamed, archived, reordered, never
  deleted.
-->
<script lang="ts">
  import { REFERENCE_LIST_NAMES } from '../../application/dependencies';
  import PageHeader from '$presentation/components/PageHeader.svelte';
  import ReferenceListEditor from '$presentation/components/ReferenceListEditor.svelte';
  import { t } from '$presentation/i18n/locale';
</script>

<a href="/" class="mb-3 inline-block text-sm text-accent hover:underline">{t.values.back}</a>

<PageHeader title={t.pages.values.title} intro={t.pages.values.intro} />

<div class="grid max-w-5xl gap-4 lg:grid-cols-3">
  {#each REFERENCE_LIST_NAMES as list (list)}
    <ReferenceListEditor {list} />
  {/each}
</div>
