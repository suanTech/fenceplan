<script lang="ts">
  let {
    label,
    options,
    value,
    onchange,
  }: {
    label: string;
    options: readonly string[];
    value: string;
    onchange: (option: string) => void;
  } = $props();
</script>

<div role="group" aria-label={label}>
  {#each options as option (option)}
    <button aria-pressed={value === option} onclick={() => onchange(option)}>{option}</button>
  {/each}
</div>

<style>
  div {
    display: flex;
    background: #eff2ef;
    border-radius: 10px;
    padding: 4px;
    flex-wrap: wrap;
  }
  button {
    flex: auto;
    background: transparent;
    border: none;
    color: var(--soft);
    font-size: 14px;
    padding: 0 9px;
  }
  button[aria-pressed='true'] {
    background: white;
    box-shadow: 0 1px 4px #0002;
    color: var(--green);
  }
</style>
