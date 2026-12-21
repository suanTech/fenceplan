<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  import Button from './Button.svelte';
  let { title, children }: { title: string; children: Snippet } = $props();
  let dialog: HTMLDialogElement;
  export function open() {
    dialog.showModal();
  }
</script>

<dialog bind:this={dialog} aria-label={title}>
  <header>
    <h2>{title}</h2>
    <Button label="Close" variant="icon" onclick={() => dialog.close()}><X size={18} /></Button>
  </header>
  {@render children()}
</dialog>

<style>
  dialog {
    margin: auto 0 0 auto;
    width: min(100%, 420px);
    height: 100dvh;
    max-height: 100%;
    max-width: 100%;
    padding: 22px;
    color: inherit;
    border: 0;
  }
  dialog::backdrop {
    background: #103e3266;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  @media (max-width: 600px) {
    dialog {
      height: auto;
      border-radius: 16px 16px 0 0;
    }
  }
</style>
