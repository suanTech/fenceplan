<script lang="ts">
  import { elevation } from '../model/elevation';
  let {
    widths,
    active = -1,
    select,
  }: { widths: number[]; active?: number; select?: (index: number) => void } = $props();
  const colors = ['#f1c38b', '#edbb83', '#f3c998', '#e8b57b', '#f5ca94'];
  const fmt = new Intl.NumberFormat('en-AU');
  let {
    postY,
    postHeight,
    capY,
    capWidth,
    top,
    postWidth,
    posts,
    bays,
    labelY,
    boardHeight,
    nails,
    ground,
  } = $derived(elevation(widths));
  let paperWidth = $state(0);
  // Keep controls together in bay order when even one number cannot fit over its bay.
  let separate = $derived(
    paperWidth > 0 &&
      bays.some(
        (b) => (paperWidth * b.labelWidth) / 100 < Math.max(48, fmt.format(b.width).length * 9 + 8),
      ),
  );
</script>

<div class="paper" bind:clientWidth={paperWidth}>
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
    <rect x="12" y={ground} width="656" height="13" fill="url(#earth)" />
    <path d="M12 {ground}H668" stroke="#789080" />
    {#each bays as bay, i (i)}
      <g transform="translate({bay.start},{top})">
        {#each bay.boards as { offset, size, center, radius }, j (j)}
          <rect
            x={offset}
            width={size}
            height={boardHeight}
            fill={colors[j % 5]}
            stroke="#996539"
            stroke-width={Math.min(0.85, size * 0.1)}
          />
          {#each nails as y (y)}<circle cx={center} cy={y} r={radius} fill="#79502e" />{/each}
        {/each}
        <rect width={bay.w} height={boardHeight} fill="url(#grain)" />
        <path d={bay.dimension} stroke="#73877d" fill="none" />
        {#if i === active}<path d={bay.underline} stroke="#147553" stroke-width="4" />{/if}
      </g>
    {/each}
    {#each posts as { x, capX } (x)}
      <rect
        {x}
        y={postY}
        width={postWidth}
        height={postHeight}
        fill="url(#post)"
        stroke="#81532f"
      />
      <rect x={capX} y={capY} width={capWidth} height="4" fill="#cb9359" stroke="#81532f" />
    {/each}
  </svg>
  <div class={{ separate }}>
    {#each bays as b, i (i)}
      <button
        disabled={!select}
        aria-label={'Edit bay ' + (i + 1)}
        onclick={() => select?.(i)}
        class={{ active: active === i }}
        style:max-width={separate ? undefined : b.labelWidth + '%'}
        style:left={b.labelX + '%'}
        style:top={labelY + '%'}
      >
        {#if separate}Bay {i + 1} ·
        {/if}{fmt.format(b.width)} mm
      </button>
    {/each}
  </div>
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
    width: max-content;
    white-space: normal;
    line-height: 1.2;
    font-size: clamp(11px, 1.2vw, 15px);
    box-shadow: 0 2px 4px #0001;
  }
  .separate {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .separate button {
    position: static;
    transform: none;
    min-height: 44px;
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
