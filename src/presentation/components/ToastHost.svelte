<!--
  ToastHost
  Where the toasts of the notifications store appear, at the bottom right of the window.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';
  import type { Notifications } from '$presentation/stores/notifications.svelte';
  import Toast from './Toast.svelte';

  let { notifications }: { notifications: Notifications } = $props();
</script>

<section aria-label={t.common.notifications} class="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
  {#each notifications.toasts as toast (toast.id)}
    <Toast {toast} ondismiss={notifications.dismiss} />
  {/each}
</section>
