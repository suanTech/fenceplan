<script lang="ts">
  import { Trash2 } from '@lucide/svelte';
  import Button from './Button.svelte';
  import type { Snippet } from 'svelte';
  let {
    number,
    active,
    children,
    remove,
  }: { number: number; active: boolean; children: Snippet; remove: () => void } = $props();
</script>

<div class={{ active }}>
  <b>{number}</b>
  <section>{@render children()}</section>
  <Button variant="icon" label={'Remove bay ' + number} onclick={remove}>
    <Trash2 size={16} />
  </Button>
</div>

<style>
  div {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 6px 0 6px 9px;
    border-radius: 10px;
    border: 1px solid transparent;
    margin-inline: -7px;
  }
  .active {
    background: #ebf6ef;
    border-color: #b6e1c7;
  }
  b {
    font-size: 12px;
    line-height: 24px;
    min-width: 24px;
    text-align: center;
    margin-top: 10px;
    border-radius: 6px;
    background: #edf1ee;
  }
  .active b {
    background: var(--green);
    color: white;
  }
  section {
    flex: 1;
    min-width: 0;
  }
  @media (max-width: 360px) {
    b {
      display: none;
    }
  }
</style>
