<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children, compact = false }: { children: Snippet; compact?: boolean } = $props();
</script>

<div class={['flex flex-col', compact ? 'gap-2' : 'gap-4']}>{@render children()}</div>
