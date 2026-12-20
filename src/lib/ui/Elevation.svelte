<script lang="ts">
  let {
    widths,
    active = -1,
    select,
  }: { widths: number[]; active?: number; select?: (index: number) => void } = $props();
  const colors = ['#f1c38b', '#edbb83', '#f3c998', '#e8b57b', '#f5ca94'];
  const fmt = new Intl.NumberFormat('en-AU');
  let scale = $derived(
    Math.min(0.13, 636 / (widths.reduce((a, b) => a + b, 0) + 100 * (widths.length + 1))),
  );
  let height = $derived(1800 * scale);
  let top = $derived(190 - height / 2);
  let bays = $derived.by(() => {
    let x = (680 - (widths.reduce((a, b) => a + b, 0) + 100 * (widths.length + 1)) * scale) / 2;
    return widths.map((width) => {
      const start = x;
      x += (width + 100) * scale;
      const pitch = width > 65000 ? (width * scale) / 650 : 100 * scale;
      const boards = Array.from({ length: Math.min(650, Math.ceil(width / 100)) }, (_, j) => ({
        pitch,
        w: Math.max(0, Math.min(pitch, width * scale - j * pitch)),
      }));
      return { start, w: width * scale, width, boards };
    });
  });
</script>

<div class="paper">
  <svg
    viewBox="0 0 680 370"
    role="img"
    aria-label="Timber fence, {widths.join(' and ')} millimetres"
  >
    <defs>
      <pattern id="earth" patternUnits="userSpaceOnUse" width="9" height="11">
        <path d="M0 11L9 0" stroke="#b7c3b9" />
      </pattern>
      <pattern id="grain" width="47" height="130" patternUnits="userSpaceOnUse">
        {#each Array.from({ length: 13 }, (_, i) => i) as i (i)}<path
            d="M{(i * 17) % 47} {(i * 27) % 118}q{Math.cos(i) * 2} 18 0 41"
            stroke="#884c20"
            stroke-opacity=".2"
            fill="none"
          />{/each}
      </pattern>
      <linearGradient id="post">
        <stop stop-color="#b07d4d" /><stop offset=".25" stop-color="#dfb17e" /><stop
          offset=".8"
          stop-color="#c68f59"
        /><stop offset=".82" stop-color="#976238" />
      </linearGradient>
    </defs>
    <rect x="12" y={top + height} width="656" height="13" fill="url(#earth)" />
    <path d="M12 {top + height}H668" stroke="#789080" />
    {#each bays as bay, i (i)}
      <g transform="translate({bay.start + 100 * scale},{top})">
        {#each bay.boards as { pitch, w }, j (j)}
          <rect
            x={j * pitch}
            width={w}
            height={height * 0.98}
            fill={colors[j % 5]}
            stroke="#996539"
            stroke-width={Math.min(0.85, w * 0.1)}
          />
          {#each [0.15, 0.85] as fraction (fraction)}<circle
              cx={j * pitch + w / 2}
              cy={height * fraction}
              r={Math.min(1.3, w / 7)}
              fill="#79502e"
            />{/each}
        {/each}
        <rect width={bay.w} height={height * 0.98} fill="url(#grain)" />
        <path d="M0 -8V-38 M{bay.w} -8V-38 M0 -28H{bay.w}" stroke="#73877d" fill="none" />
        {#if i === active}<path
            d="M0 {height + 19}H{bay.w}"
            stroke="#147553"
            stroke-width="4"
          />{/if}
      </g>
    {/each}
    {#each [...bays.map((b) => b.start), 680 - bays[0].start - 100 * scale] as x (x)}
      <rect
        {x}
        y={top - 10}
        width={100 * scale}
        height={height + 10}
        fill="url(#post)"
        stroke="#81532f"
      />
      <rect
        x={x - 1}
        y={top - 12}
        width={100 * scale + 2}
        height="4"
        fill="#cb9359"
        stroke="#81532f"
      />
    {/each}
  </svg>
  {#each bays as b, i (i)}
    {#if b.w > 117}
      <button
        disabled={!select}
        aria-label={'Edit bay ' + (i + 1)}
        onclick={() => select?.(i)}
        class={{ active: active === i }}
        style:left={(b.start + 100 * scale + b.w / 2) / 6.8 + '%'}
        style:top={(top - 28) / 3.7 + '%'}
      >
        {fmt.format(b.width)} mm
      </button>
    {/if}
  {/each}
</div>

<style>
  .paper {
    position: relative;
    aspect-ratio: 680/370;
    width: 100%;
  }
  svg {
    width: 100%;
    display: block;
  }
  button {
    position: absolute;
    transform: translate(-50%, -50%);
    min-height: 34px;
    padding: 0 9px;
    color: #304c40;
    white-space: nowrap;
    font-size: clamp(11px, 1.2vw, 15px);
    box-shadow: 0 2px 4px #0001;
  }
  button:disabled {
    opacity: 1;
  }
  button.active {
    color: #105f45;
    border-color: #40966e;
    background: #e6f6eb;
  }
  @media (max-width: 550px) {
    button {
      padding: 0 5px;
      min-height: 28px;
    }
  }
</style>
