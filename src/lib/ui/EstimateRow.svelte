<script lang="ts">
  let {
    label,
    value,
    overridden = false,
  }: { label: string; value?: string; overridden?: boolean } = $props();
</script>

<div>
  {label}
  {#if !value}<small>Missing</small>{:else}
    {#if overridden}<small>Overridden</small>{/if}<b>{value}</b>{/if}
</div>

<style>
  div {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--line);
    padding-block: 12px;
  }
  small {
    background: #fff4dc;
    color: #8a4b03;
    padding: 3px 7px;
    border-radius: 5px;
  }
</style>
