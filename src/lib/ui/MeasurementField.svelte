<script lang="ts">
  const id = $props.id();
  let {
    label,
    value = $bindable(),
    input = $bindable(),
    unit = 'mm',
    error,
    onfocus,
    oncommit,
    oncancel,
  }: {
    label: string;
    value: string;
    input?: HTMLInputElement;
    unit?: string;
    error?: string;
    onfocus?: () => void;
    oncommit?: () => void;
    oncancel?: () => void;
  } = $props();
</script>

<label>
  {label}<span>
    <input
      bind:this={input}
      bind:value
      {onfocus}
      onblur={oncommit}
      inputmode="numeric"
      aria-invalid={!!error}
      aria-describedby={error ? id + ' ' + id + '-error' : id}
      onkeydown={(event) => {
        if (event.key === 'Escape') oncancel?.();
        if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
      }}
    />
    <span {id}>{unit}</span>
  </span>
</label>
{#if error}
  <div
    role="alert"
    id={id + '-error'}
    {@attach (node) => {
      if (oncommit) node.scrollIntoView({ block: 'nearest' });
    }}
  >
    {error}
  </div>
{/if}

<style>
  label,
  label > span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  label {
    justify-content: space-between;
    font-weight: 550;
    font-size: 14px;
  }
  label > span {
    background: white;
    border: 1px solid var(--line);
    border-radius: 8px;
    color: var(--soft);
    font-size: 13px;
    padding-right: 9px;
    font-weight: 400;
  }
  input {
    width: clamp(66px, 20vw, 91px);
    height: 42px;
    border: 0;
    border-radius: 8px;
    text-align: right;
    font-size: 16px;
    color: #20362e;
  }
  label > span:has([aria-invalid='true']) {
    border-color: #af4222;
  }
  div {
    font-size: 13px;
    color: #8f3417;
    padding-top: 6px;
  }
</style>
