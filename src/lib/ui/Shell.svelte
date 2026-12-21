<script lang="ts">
  import type { Snippet } from 'svelte';
  import { resolve } from '$app/paths';
  import { Fence, ChevronLeft } from '@lucide/svelte';
  let { children, planner = false }: { children: Snippet; planner?: boolean } = $props();
</script>

<header>
  <nav>
    <strong><Fence size={32} strokeWidth={2.4} />Fenceplan</strong>
    {#if planner}<a href={resolve('/')}><ChevronLeft size={17} /> Projects</a>{:else}<span>
        Fence planner
      </span>{/if}
  </nav>
</header>
<main>{@render children()}</main>

<style>
  :global(*) {
    box-sizing: border-box;
  }
  :global(body) {
    margin: 0;
    background: #f4f6f3;
    color: #1b3028;
    font:
      15px/1.45 system-ui,
      sans-serif;
    --green: #11634a;
    --line: #dce4dd;
    --soft: #64756d;
    font-variant-numeric: tabular-nums;
  }
  :global(button),
  :global(input) {
    font: inherit;
    color: inherit;
  }
  :global(button),
  a {
    background: white;
    display: inline-flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 0 15px;
    border-radius: 9px;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid var(--line);
    text-decoration: none;
    color: var(--green);
  }
  :global(button:hover),
  a:hover {
    background: #ecf5ef;
  }
  :global(button:disabled) {
    opacity: 0.45;
    cursor: default;
  }
  :global(:focus-visible) {
    outline: 3px solid #409d72;
    outline-offset: 3px;
  }
  :global(h1),
  :global(h2) {
    letter-spacing: -0.04em;
    line-height: 1.15;
    margin: 0;
  }
  :global(h2) {
    font-size: 18px;
  }
  :global(.card) {
    border: 1px solid var(--line);
    border-radius: 16px;
    overflow: hidden;
    background: white;
    box-shadow: 0 2px 5px #17392008;
  }
  nav,
  main {
    width: min(92%, 1220px);
    margin: auto;
  }
  header {
    border-bottom: 1px solid var(--line);
    background: white;
  }
  nav,
  strong {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  nav {
    justify-content: space-between;
    height: 68px;
  }
  strong {
    font-size: 23px;
    letter-spacing: -1px;
    color: #154b39;
  }
  nav span {
    font-size: 13px;
    color: var(--soft);
  }
  a {
    padding: 0 10px;
    border: none;
    font-size: 14px;
  }
  @media (max-width: 500px) {
    strong {
      font-size: 20px;
    }
    nav {
      height: 60px;
    }
  }
</style>
