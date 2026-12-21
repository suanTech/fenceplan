<script lang="ts">
  import './theme.css';
  import type { Snippet } from 'svelte';
  import { resolve } from '$app/paths';
  import { Fence, ChevronLeft } from '@lucide/svelte';
  let { children, title, actions }: { children: Snippet; title?: string; actions?: Snippet } =
    $props();
</script>

<header>
  <nav>
    <strong><Fence size={32} strokeWidth={2.4} />Fenceplan</strong>
    {#if title}<h1>{title}</h1>
      <a href={resolve('/')}>
        <ChevronLeft size={17} /> Projects
      </a>{@render actions?.()}{:else}<span> Fence planner </span>{/if}
  </nav>
</header>
<main>{@render children()}</main>

<style>
  header {
    position: sticky;
    top: 0;
    z-index: 2;
  }
  nav,
  main {
    width: min(92%, 1260px);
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

  h1 {
    margin-right: auto;
    border-left: 1px solid var(--line);
    padding: 6px 0 6px 22px;
    margin-left: 12px;
    font-size: 18px;
  }
  main {
    padding: clamp(16px, 2vw, 30px) 0 110px;
  }
  @media (max-width: 670px) {
    nav:has(h1) {
      height: auto;
      display: grid;
      grid-template-columns: 1fr auto;
      padding: 6px 0 10px;
      gap: 3px;
    }
    h1 {
      grid-row: 2;
      border: none;
      padding: 0;
      margin: 0;
      font-size: 21px;
    }
    a {
      grid-row: 1;
      grid-column: 2;
    }
  }
</style>
