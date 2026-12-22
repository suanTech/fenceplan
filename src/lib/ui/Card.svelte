<script lang="ts">
  import type { Snippet } from 'svelte';
  let {
    title,
    children,
    icon,
    actions,
    caption,
    flush = false,
  }: {
    title: string;
    children: Snippet;
    icon?: Snippet;
    actions?: Snippet;
    caption?: string;
    flush?: boolean;
  } = $props();
</script>

<section class="card" aria-label={title}>
  <header>
    <h2>{@render icon?.()}{title}</h2>
    {@render actions?.()}
  </header>
  <div class={{ padded: !flush }}>{@render children()}</div>
  {#if caption}<p>{caption}</p>{/if}
</section>

<style>
  header,
  h2 {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  header {
    padding: 12px 18px;
    min-height: 56px;
    justify-content: space-between;
    border-bottom: 1px solid var(--line);
  }
  .padded {
    padding: 16px;
  }
  p {
    margin: 0;
    padding: 12px 18px;
    font-size: 13px;
    color: var(--soft);
    border-top: 1px solid var(--line);
  }
  @media (min-width: 900px) {
    header {
      min-height: 70px;
      padding-inline: 22px;
    }
    .padded {
      padding: 22px;
    }
  }
</style>
