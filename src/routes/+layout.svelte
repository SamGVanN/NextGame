<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import AppRoot from '$presentation/components/AppRoot.svelte';
	import { isDesktopApp, startApplication } from '../composition-root';
	import '../app.css';

	let { children }: { children: Snippet } = $props();
</script>

<AppRoot start={startApplication} isDesktop={isDesktopApp()} currentPath={page.url.pathname}>
	{@render children()}
</AppRoot>
