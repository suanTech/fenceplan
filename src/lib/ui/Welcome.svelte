<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { Plus, ArrowRight, Ruler } from '@lucide/svelte';
  import Button from './Button.svelte';
  import AppShell from './AppShell.svelte';
  import Elevation from './Elevation.svelte';
  let ready = $state(false);
  onMount(() => {
    ready = true;
  });
  function open(mode: 'blank' | 'example') {
    sessionStorage.removeItem('fenceplan:' + mode);
    void goto(resolve('/planner/[mode]', { mode }));
  }
</script>

<AppShell>
  <section class="card">
    <div class="intro">
      <small><Ruler size={18} /> Timber fencing</small>
      <h1>Plan your fence</h1>
      <p>Enter each bay width to see the drawing and total coverage as you measure.</p>
      <div class="actions">
        <Button disabled={!ready} onclick={() => open('blank')}>
          <Plus size={18} /> Start blank
        </Button>
        <Button disabled={!ready} variant="primary" onclick={() => open('example')}>
          Try example <ArrowRight size={18} />
        </Button>
      </div>
      <aside>Drafts stay in this tab. Starting again replaces that draft.</aside>
    </div>
    <div class="drawing"><Elevation widths={[2400, 2100]} /><b>4,500 mm · 2 bays</b></div>
  </section>
</AppShell>

<style>
  section {
    display: grid;
    margin: 0 auto;
    max-width: 1120px;
  }
  .intro {
    padding: clamp(22px, 4vw, 50px);
  }
  small,
  .actions {
    display: flex;
    gap: 9px;
    align-items: center;
    color: var(--green);
    font-weight: 600;
  }
  h1 {
    font-size: clamp(32px, 3.2vw, 46px);
    margin-top: 16px;
  }
  p {
    color: var(--soft);
    max-width: 370px;
    font-size: 16px;
    margin: 14px 0 24px;
  }
  aside {
    font-size: 12px;
    color: var(--soft);
    margin-top: 19px;
  }
  .actions {
    flex-wrap: wrap;
  }
  .drawing {
    padding: 38px 5% 24px;
    background:
      radial-gradient(#cbdace 1px, transparent 1px) center/17px 17px,
      #f5f9f4;
    display: grid;
    align-content: center;
    text-align: center;
    color: var(--green);
    font-size: 14px;
    grid-row: 1;
  }
  b {
    background: #f5f9f4;
    justify-self: center;
    padding: 4px 12px;
  }
  @media (min-width: 850px) {
    section {
      grid-template-columns: 43% 57%;
    }
    .drawing {
      grid-column: 2;
      padding: 64px 7%;
    }
  }
</style>
