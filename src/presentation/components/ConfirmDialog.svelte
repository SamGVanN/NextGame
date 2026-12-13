<!--
  ConfirmDialog
  Asks the user to confirm an action, such as a deletion. `open` is bindable; confirming calls
  `onconfirm` then closes the window, cancelling only closes it.
-->
<script lang="ts">
  import { t } from '$presentation/i18n/locale';
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';

  interface Props {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    /** True for an action that removes data: the confirm button is red */
    danger?: boolean;
    onconfirm: () => void;
  }

  let { open = $bindable(), title, message, confirmLabel, danger = false, onconfirm }: Props = $props();

  function confirm(): void {
    open = false;
    onconfirm();
  }
</script>

<Modal bind:open {title}>
  <p class="text-sm">{message}</p>
  {#snippet footer()}
    <Button onclick={() => (open = false)}>{t.common.cancel}</Button>
    <Button variant={danger ? 'danger' : 'primary'} onclick={confirm}>{confirmLabel}</Button>
  {/snippet}
</Modal>
