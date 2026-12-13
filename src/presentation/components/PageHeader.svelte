<!--
  PageHeader
  Title and short introduction of a page.
-->
<script lang="ts">
  let { title, intro }: { title: string; intro: string } = $props();
</script>

<header class="mb-5">
  <h1 class="text-xl font-semibold">{title}</h1>
  <p class="text-sm text-ink-muted">{intro}</p>
</header>
