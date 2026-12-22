<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { Plus, ChevronUp, Undo2, SlidersHorizontal, Fence } from '@lucide/svelte';
  import AppShell from './AppShell.svelte';
  import Elevation from './Elevation.svelte';
  import Grid from './Grid.svelte';
  import Stack from './Stack.svelte';
  import Card from './Card.svelte';
  import BayRow from './BayRow.svelte';
  import MeasurementField from './MeasurementField.svelte';
  import Button from './Button.svelte';
  import DrawingSurface from './DrawingSurface.svelte';
  import StickySummary from './StickySummary.svelte';
  import Drawer from './Drawer.svelte';
  import EstimateRow from './EstimateRow.svelte';
  let { example }: { example: boolean } = $props();
  let widths = $state<number[]>([]),
    values = $state<string[]>([]),
    active = $state(0),
    ready = $state(false);
  let history = $state<number[][]>([]),
    saved = $state(true);
  let inputs: HTMLInputElement[] = [];
  const valid = (s: string) => /^\d+$/.test(s) && Number(s) > 0 && Number(s) <= 1000000;
  const key = () => 'fenceplan:' + (example ? 'example' : 'blank');
  function display(next: number[]) {
    widths = [...next];
    values = next.map(String);
    active = Math.min(active, Math.max(0, next.length - 1));
  }
  onMount(() => {
    display(example ? [2400, 2100] : []);
    try {
      const raw = sessionStorage.getItem(key());
      if (raw) {
        const previous: unknown = JSON.parse(raw);
        if (
          Array.isArray(previous) &&
          previous.every((n) => typeof n === 'number' && valid(String(n)))
        )
          display(previous);
      }
    } catch {
      saved = false;
    }
    ready = true;
  });
  function persist() {
    try {
      sessionStorage.setItem(key(), JSON.stringify(widths));
      saved = true;
    } catch {
      saved = false;
    }
  }
  function change(next: number[]) {
    history = [...history.slice(-49), [...widths]];
    display(next);
    persist();
  }
  function commit(i: number) {
    if (valid(values[i]) && Number(values[i]) !== widths[i])
      change(widths.map((w, j) => (i === j ? Number(values[i]) : w)));
  }
  async function focus(i: number) {
    active = i;
    await tick();
    inputs[i]?.focus();
    inputs[i]?.select();
  }
  function undo() {
    const prev = history.pop();
    if (prev) {
      display(prev);
      persist();
    }
  }
  const fmt = new Intl.NumberFormat('en-AU');
  let drawer = $state<Drawer>();
  let coverage = $derived(fmt.format(widths.reduce((a, b) => a + b, 0)) + ' mm');
</script>

<AppShell title={example ? 'Example fence' : 'New fence'}>
  {#snippet actions()}
    <Button disabled={!history.length} onclick={undo}><Undo2 size={16} />Undo</Button>
  {/snippet}
  {#if ready}
    <Grid variant="planner">
      <Card
        title="Front elevation"
        flush
        caption={widths.length
          ? 'Select a width to edit. Widths exclude posts.'
          : 'Each bay is the space between two posts.'}
      >
        <DrawingSurface>
          {#if widths.length}<Elevation {widths} {active} select={focus} />
          {:else}<div class="empty">
              <Fence size={42} /><b>No bays yet</b>Add a bay to start drawing.
            </div>{/if}
        </DrawingSurface>
      </Card>
      <Card title="Fence settings" caption="Timber palings · 1,800 mm high">
        {#snippet icon()}<SlidersHorizontal size={18} color="var(--green)" />{/snippet}
        <Stack compact>
          <h3>Bay widths</h3>
          {#each widths as width, i (i)}
            <BayRow
              number={i + 1}
              active={i === active}
              remove={() => change(widths.filter((_, j) => i !== j))}
            >
              <MeasurementField
                label={'Bay ' + (i + 1) + ' width'}
                bind:input={inputs[i]}
                bind:value={values[i]}
                onfocus={() => (active = i)}
                oncommit={() => commit(i)}
                oncancel={() => (values[i] = String(width))}
                error={valid(values[i])
                  ? undefined
                  : 'Enter a positive whole number up to 1,000,000 mm. The last valid width is still shown.'}
              />
            </BayRow>
          {/each}
          <Button
            variant="add"
            onclick={() => {
              change([...widths, widths.at(-1) ?? 2100]);
              void focus(widths.length - 1);
            }}
          >
            <Plus size={18} />Add bay
          </Button>
        </Stack>
      </Card>
    </Grid>
    <StickySummary
      {coverage}
      bays={widths.length}
      warning={saved ? undefined : 'Storage unavailable. Reloading loses changes.'}
    >
      <Button variant="inverse" onclick={() => drawer?.open()}>
        Summary <ChevronUp size={16} />
      </Button>
    </StickySummary>
    <Drawer bind:this={drawer} title="Plan summary">
      <Stack>
        <EstimateRow label="Coverage" value={coverage} />
        {#each widths as width, i (i)}
          <EstimateRow label={'Bay ' + (i + 1)} value={fmt.format(width) + ' mm'} />
        {/each}
        <small>{saved ? 'This tab only' : 'Storage unavailable'}</small>
      </Stack>
    </Drawer>
  {/if}
</AppShell>

<style>
  .empty {
    min-height: 150px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--green);
  }
</style>
