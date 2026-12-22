<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, children, actions }: { title: string; children: Snippet; actions?: Snippet } =
    $props();
</script>

<aside class="card">
  <small>Decision needed</small>
  <h3>{title}</h3>
  {@render children()}{@render actions?.()}
</aside>

<style>
  aside {
    padding: 16px;
    border-left: 4px solid #d48612;
    font-size: 14px;
  }
  small {
    color: #975109;
    font-weight: 650;
  }
  h3 {
    margin: 6px 0;
  }
</style>
