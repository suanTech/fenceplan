<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children, variant = 'equal' }: { children: Snippet; variant?: 'planner' | 'equal' } =
    $props();
</script>

<div class={variant}>{@render children()}</div>

<style>
  div {
    display: grid;
    gap: 16px;
    align-items: start;
    grid-template-columns: minmax(0, 1fr);
  }
  @media (min-width: 900px) {
    div {
      gap: 22px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .planner {
      grid-template-columns: minmax(0, 1fr) 365px;
    }
  }
</style>
