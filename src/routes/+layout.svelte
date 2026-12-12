<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import { exposeForDebugging } from '../composition-root';
	import '../app.css';

	let { children }: { children: Snippet } = $props();

	onMount(() => {
		// Development only. A database that fails to open surfaces as an unhandled rejection.
		void exposeForDebugging();
	});
</script>

{@render children()}
