<!--
  Badge
  A short label: a status, a platform, a score.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

  let { tone = 'neutral', children }: { tone?: Tone; children: Snippet } = $props();

  const TONES: Record<Tone, string> = {
    neutral: 'bg-surface text-ink-muted border-line',
    accent: 'bg-accent-soft text-accent-strong border-transparent',
    success: 'bg-success-soft text-success border-transparent',
    warning: 'bg-warning-soft text-warning border-transparent',
    danger: 'bg-danger-soft text-danger border-transparent',
  };
</script>

<span
  data-tone={tone}
  class={['inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap', TONES[tone]]}
>
  {@render children()}
</span>
