<script lang="ts">
  import type { Snippet } from 'svelte';
  let {
    coverage,
    bays,
    warning,
    children,
  }: { coverage: string; bays: number; warning?: string; children?: Snippet } = $props();
</script>

<section aria-label="Project summary">
  {#if warning}<p role="alert">{warning}</p>{/if}
  <div>
    <span>Coverage<b>{coverage}</b></span><span>Bays<b>{bays}</b></span>{@render children?.()}
  </div>
</section>

<style>
  section {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 1;
    background: #103e32;
    color: white;
  }
  p {
    margin: 0;
    padding: 6px 4%;
    color: #643300;
    background: #ffedc3;
    font-size: 13px;
    font-weight: 600;
  }
  div {
    display: flex;
    align-items: center;
    width: min(92%, 1260px);
    margin: auto;
    min-height: 74px;
    color: #c2ddd1;
    font-size: 12px;
    gap: clamp(10px, 4vw, 36px);
  }
  p + div {
    min-height: 60px;
  }
  span + span {
    margin-right: auto;
    border-left: 1px solid #ffffff40;
    padding-left: clamp(10px, 4vw, 36px);
  }
  b {
    display: block;
    font-size: clamp(16px, 3vw, 21px);
    color: white;
  }
</style>
