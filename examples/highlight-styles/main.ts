import { ChartGPU } from '../../src/index';
import type { ChartGPUInstance, ChartGPUOptions, DataPoint, HighlightConfig } from '../../src/index';

const showError = (message: string): void => {
  const el = document.getElementById('error');
  if (!el) return;
  el.textContent = message;
  el.style.display = 'block';
};

const createSineWave = (count: number): ReadonlyArray<DataPoint> => {
  const n = Math.max(2, Math.floor(count));
  const out: DataPoint[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = t * Math.PI * 2;
    const y = Math.sin(x) * 0.95;
    out[i] = [x, y] as const;
  }

  return out;
};

const attachResizeObserver = (
  containers: ReadonlyArray<HTMLElement>,
  charts: ReadonlyArray<ChartGPUInstance>
): ResizeObserver => {
  let rafId: number | null = null;

  const schedule = (): void => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      for (const chart of charts) chart.resize();
    });
  };

  const ro = new ResizeObserver(() => schedule());
  for (const el of containers) ro.observe(el);
  return ro;
};

const createOptions = (highlight: HighlightConfig): ChartGPUOptions => ({
  grid: { left: 64, right: 24, top: 24, bottom: 56 },
  xAxis: { type: 'value', min: 0, max: Math.PI * 2, name: 'Angle (rad)' },
  yAxis: { type: 'value', min: -1.1, max: 1.1, name: 'Amplitude' },
  palette: ['#4a9eff'],
  tooltip: { show: false },
  highlight,
  animation: false,
  series: [
    {
      type: 'line',
      name: 'sin(x)',
      data: createSineWave(300),
      color: '#4a9eff',
      lineStyle: { width: 2, opacity: 1 },
    },
  ],
});

async function main(): Promise<void> {
  const ringContainer = document.getElementById('chart-ring');
  const solidContainer = document.getElementById('chart-solid');
  if (!(ringContainer instanceof HTMLElement) || !(solidContainer instanceof HTMLElement)) {
    throw new Error('Highlight styles containers not found');
  }

  const ringChart = await ChartGPU.create(
    ringContainer,
    createOptions({ style: 'ring', radius: 7, ringWidth: 2, borderWidth: 1 })
  );
  const solidChart = await ChartGPU.create(
    solidContainer,
    createOptions({ style: 'solid', radius: 8, borderWidth: 3, borderColor: '#ffffff' })
  );

  const charts = [ringChart, solidChart] as const;
  const ro = attachResizeObserver([ringContainer, solidContainer], charts);

  for (const chart of charts) chart.resize();

  let disposed = false;
  const cleanup = (): void => {
    if (disposed) return;
    disposed = true;
    ro.disconnect();
    for (const chart of charts) chart.dispose();
  };

  window.addEventListener('beforeunload', cleanup);
  import.meta.hot?.dispose(cleanup);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    main().catch((err) => {
      console.error(err);
      showError(err instanceof Error ? err.message : String(err));
    });
  });
} else {
  main().catch((err) => {
    console.error(err);
    showError(err instanceof Error ? err.message : String(err));
  });
}
