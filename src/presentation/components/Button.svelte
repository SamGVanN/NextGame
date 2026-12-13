<!--
  Button
  A button of the interface. Every attribute of <button> is passed through (onclick, disabled...).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

  interface Props extends HTMLButtonAttributes {
    /** primary: the main action of a view; danger: an action that removes data */
    variant?: Variant;
    children: Snippet;
  }

  let { variant = 'secondary', type = 'button', class: className = '', children, ...rest }: Props = $props();

  const VARIANTS: Record<Variant, string> = {
    primary: 'bg-accent text-white hover:bg-accent-strong border-transparent',
    secondary: 'bg-panel text-ink hover:bg-surface border-line',
    danger: 'bg-danger text-white hover:opacity-90 border-transparent',
    ghost: 'bg-transparent text-ink-muted hover:bg-surface hover:text-ink border-transparent',
  };
</script>

<button
  {type}
  data-variant={variant}
  class={[
    'inline-flex items-center justify-center gap-2 rounded-card border px-3 py-1.5 text-sm font-medium',
    'transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    className,
  ]}
  {...rest}
>
  {@render children()}
</button>
