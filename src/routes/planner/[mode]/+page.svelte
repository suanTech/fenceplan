<script lang="ts">
  import { page } from '$app/state';
  import Planner from '../../../lib/ui/Planner.svelte';
</script>

<svelte:head><title>Fenceplan · Planner</title></svelte:head>
{#key page.params.mode}
  <Planner example={page.params.mode === 'example'} />
{/key}
