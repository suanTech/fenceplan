<script lang="ts">
  import type { Snippet } from 'svelte';
  let {
    variant = 'default',
    children,
    onclick,
    disabled = false,
    loading = false,
    label,
  }: {
    variant?: 'default' | 'primary' | 'add' | 'icon' | 'inverse';
    children: Snippet;
    onclick?: () => void;
    disabled?: boolean;
    loading?: boolean;
    label?: string;
  } = $props();
</script>

<button
  type="button"
  class={variant}
  disabled={disabled || loading}
  aria-busy={loading}
  aria-label={label}
  {onclick}
>
  {#if loading}Loading…{:else}{@render children()}{/if}
</button>

<style>
  .primary {
    background: var(--green);
    color: white;
  }
  .primary:hover {
    background: #0b4937;
  }
  .add {
    border: 1px dashed #8eb69f;
    width: 100%;
  }
  .icon {
    background: transparent;
    color: var(--soft);
    padding: 0;
    width: 44px;
    border: none;
  }
  .inverse {
    background: #ffffff18;
    color: white;
    border: 0;
    font-size: 14px;
  }
  .inverse:hover {
    background: #ffffff30;
  }
</style>
