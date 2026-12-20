<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { Plus, Trash2, Undo2, SlidersHorizontal, Fence } from '@lucide/svelte';
  import Shell from './Shell.svelte';
  import Elevation from './Elevation.svelte';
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
</script>

<Shell planner>
  <div class="title">
    <h1>{example ? 'Example fence' : 'New fence'}</h1>
    <button disabled={!history.length} onclick={undo}><Undo2 size={16} />Undo</button>
  </div>
  {#if ready}
    <div class="layout">
      <section class="card" aria-label="Front elevation">
        <h2>Front elevation</h2>
        <div class="paper">
          {#if widths.length}<Elevation {widths} {active} select={focus} />
          {:else}<div class="empty">
              <Fence size={42} /><b>No bays yet</b><span>Add a bay to start drawing.</span>
            </div>{/if}
        </div>
        <p>
          {widths.length
            ? 'Select a width to edit it. Measurements exclude posts.'
            : 'Each bay is the space between two posts.'}
        </p>
      </section>
      <section class="card" aria-label="Fence settings">
        <h2><SlidersHorizontal size={18} />Fence settings</h2>
        <div class="controls">
          <h3>Bay widths</h3>
          {#each widths as width, i (i)}
            <div class={['field', { active: active === i }]}>
              <label>
                Bay {i + 1}<span>
                  <input
                    bind:this={inputs[i]}
                    aria-label={'Bay ' + (i + 1) + ' width'}
                    inputmode="numeric"
                    bind:value={values[i]}
                    onfocus={() => (active = i)}
                    onblur={() => commit(i)}
                    onkeydown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                      if (e.key === 'Escape') {
                        values[i] = String(width);
                        e.currentTarget.blur();
                      }
                    }}
                    aria-invalid={!valid(values[i])}
                    aria-describedby={!valid(values[i]) ? 'error-' + i : undefined}
                  />mm
                </span>
              </label>
              <button
                aria-label={'Remove bay ' + (i + 1)}
                onclick={() => change(widths.filter((_, j) => i !== j))}
              >
                <Trash2 size={16} />
              </button>
            </div>
            {#if !valid(values[i])}<div
                role="alert"
                id={'error-' + i}
                {@attach (node) => {
                  node.scrollIntoView({ block: 'nearest' });
                }}
              >
                Enter a positive whole number up to 1,000,000 mm. The last valid width is still
                shown.
              </div>{/if}
          {/each}
          <button
            class="add"
            onclick={() => {
              change([...widths, widths.at(-1) ?? 2100]);
              void focus(widths.length - 1);
            }}
          >
            <Plus size={18} />Add bay
          </button>
        </div>
        <p>Timber palings · 1,800 mm high</p>
      </section>
    </div>
    <footer aria-label="Project summary">
      <div>
        <span>Coverage<b>{fmt.format(widths.reduce((a, b) => a + b, 0))} mm</b></span><span>
          Bays<b>{widths.length}</b>
        </span><small>{saved ? 'This tab only' : 'Storage unavailable'}</small>
      </div>
    </footer>
  {/if}
</Shell>

<style>
  .title,
  .field,
  label,
  label span,
  footer div,
  h2,
  .empty {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .title {
    justify-content: space-between;
    margin: 16px 0;
  }
  h1 {
    font-size: clamp(23px, 3vw, 30px);
  }
  .layout {
    display: grid;
    gap: 16px;
    align-items: start;
    padding-bottom: 120px;
  }
  h2 {
    padding: 17px 20px;
    border-bottom: 1px solid var(--line);
  }
  .paper {
    padding: 22px 3%;
    background:
      radial-gradient(#d5ddd6 0.9px, transparent 1px) center/17px 17px,
      #fafcf9;
  }
  p {
    border-top: 1px solid var(--line);
    margin: 0;
    padding: 13px 18px;
    color: var(--soft);
    font-size: 12px;
  }
  .controls {
    padding: 16px;
  }
  h3 {
    font-size: 14px;
    margin: 0 0 8px;
  }
  .field {
    padding: 6px 4px 6px 12px;
    border-radius: 10px;
    gap: 4px;
  }
  .active {
    background: #eaf6ef;
  }
  label {
    flex: 1;
    justify-content: space-between;
    font-weight: 550;
    white-space: nowrap;
    font-size: 14px;
  }
  label span {
    border: 1px solid var(--line);
    background: white;
    border-radius: 8px;
    padding-right: 10px;
    font-weight: 400;
    color: var(--soft);
    font-size: 13px;
  }
  input {
    width: 90px;
    padding: 0 0 0 8px;
    height: 42px;
    border: 0;
    border-radius: 8px;
    font-size: 16px;
    text-align: right;
    color: #20362e;
  }
  .field button {
    color: var(--soft);
    padding: 0 12px;
    background: transparent;
    border: none;
  }
  .add {
    width: 100%;
    border: 1px dashed #8eb69f;
    margin-top: 12px;
  }
  [role='alert'] {
    scroll-margin-bottom: 90px;
    font-size: 13px;
    color: #8f3417;
    padding: 7px;
  }
  .empty {
    min-height: 150px;
    flex-direction: column;
    justify-content: center;
    color: var(--green);
  }
  .empty span {
    font-size: 13px;
  }
  footer {
    background: #103e32;
    color: white;
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
  }
  footer div {
    width: min(92%, 1220px);
    margin: auto;
    gap: 26px;
    min-height: 73px;
    color: #c2ddd1;
    font-size: 12px;
  }
  footer b {
    font-size: 19px;
    color: white;
    display: block;
  }
  footer small {
    margin-left: auto;
    font-size: 12px;
  }
  @media (min-width: 900px) {
    .layout {
      grid-template-columns: minmax(0, 1fr) 340px;
      gap: 22px;
    }
    .title {
      margin: 27px 0;
    }
    .paper {
      padding: 45px 6%;
    }
  }
</style>
