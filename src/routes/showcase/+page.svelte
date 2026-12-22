<script lang="ts">
  const loadShowcase = import.meta.env.DEV
    ? () => import('../../lib/ui/Showcase.svelte')
    : undefined;
</script>

{#if loadShowcase}
  {#await loadShowcase() then { default: Showcase }}
    <Showcase />
  {/await}
{/if}
