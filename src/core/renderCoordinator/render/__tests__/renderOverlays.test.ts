import { describe, expect, it, vi } from 'vitest';
import { resolveOptions } from '../../../../config/OptionResolver';
import { createLinearScale } from '../../../../utils/scales';
import { prepareOverlays, renderOverlays } from '../renderOverlays';

describe('prepareOverlays', () => {
  it('passes resolved highlight config to the highlight renderer', () => {
    const currentOptions = resolveOptions({
      series: [{ type: 'line', data: [[0, 0]] }],
      highlight: {
        style: 'ring',
        radius: 9,
        ringWidth: 3,
      },
    });

    const highlightPrepare = vi.fn();
    const highlightVisible = vi.fn();

    prepareOverlays(
      {
        gridRenderer: { prepare: vi.fn(), render: vi.fn(), setVisible: vi.fn(), dispose: vi.fn() },
        xAxisRenderer: { prepare: vi.fn(), render: vi.fn(), setVisible: vi.fn(), dispose: vi.fn() },
        yAxisRenderer: { prepare: vi.fn(), render: vi.fn(), setVisible: vi.fn(), dispose: vi.fn() },
        crosshairRenderer: { prepare: vi.fn(), render: vi.fn(), setVisible: vi.fn(), dispose: vi.fn() },
        highlightRenderer: {
          prepare: highlightPrepare,
          render: vi.fn(),
          setVisible: highlightVisible,
          dispose: vi.fn(),
        },
      },
      {
        currentOptions,
        xScale: createLinearScale().domain(0, 1).range(0, 80),
        yScale: createLinearScale().domain(0, 1).range(80, 0),
        gridArea: {
          left: 10,
          right: 10,
          top: 10,
          bottom: 10,
          canvasWidth: 200,
          canvasHeight: 200,
          devicePixelRatio: 2,
        },
        xTickCount: 5,
        hasCartesianSeries: true,
        effectivePointer: {
          hasPointer: true,
          isInGrid: true,
          source: 'mouse',
          x: 10,
          y: 90,
          gridX: 0,
          gridY: 80,
        },
        interactionScales: {
          xScale: createLinearScale().domain(0, 1).range(0, 80),
          yScale: createLinearScale().domain(0, 1).range(80, 0),
        },
        seriesForRender: currentOptions.series,
        withAlpha: (color) => color,
      }
    );

    expect(highlightPrepare).toHaveBeenCalledWith(
      {
        centerDeviceX: 20,
        centerDeviceY: 180,
        devicePixelRatio: 2,
        canvasWidth: 200,
        canvasHeight: 200,
        scissor: { x: 20, y: 20, w: 160, h: 160 },
      },
      currentOptions.series[0]?.color ?? '#888',
      currentOptions.highlight
    );
    expect(highlightVisible).toHaveBeenCalledWith(true);
  });
});

describe('renderOverlays', () => {
  it('renders the highlight after the crosshair so solid markers stay visible', () => {
    const order: string[] = [];

    renderOverlays(
      {
        gridRenderer: { prepare: vi.fn(), render: () => order.push('grid'), setVisible: vi.fn(), dispose: vi.fn() },
        xAxisRenderer: { prepare: vi.fn(), render: () => order.push('xAxis'), setVisible: vi.fn(), dispose: vi.fn() },
        yAxisRenderer: { prepare: vi.fn(), render: () => order.push('yAxis'), setVisible: vi.fn(), dispose: vi.fn() },
        crosshairRenderer: { prepare: vi.fn(), render: () => order.push('crosshair'), setVisible: vi.fn(), dispose: vi.fn() },
        highlightRenderer: { prepare: vi.fn(), render: () => order.push('highlight'), setVisible: vi.fn(), dispose: vi.fn() },
      },
      {
        mainPass: {} as GPURenderPassEncoder,
        topOverlayPass: {} as GPURenderPassEncoder,
        hasCartesianSeries: true,
      }
    );

    expect(order).toEqual(['grid', 'xAxis', 'yAxis', 'crosshair', 'highlight']);
  });
});
