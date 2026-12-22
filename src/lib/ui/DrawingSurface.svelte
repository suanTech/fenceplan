<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

<div>{@render children()}</div>

<style>
  div {
    padding: 20px 3%;
    background:
      radial-gradient(#d5ddd6 0.9px, transparent 1px) center/17px 17px,
      #fafcf9;
  }
  div :global(canvas),
  div :global(svg[role='img']) {
    display: block;
    width: 100%;
    height: auto;
  }
  @media (min-width: 900px) {
    div {
      padding: 28px 4%;
    }
  }
</style>
