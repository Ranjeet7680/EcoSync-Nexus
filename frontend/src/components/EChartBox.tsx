import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";

interface EChartBoxProps {
  option: echarts.EChartsOption;
  className?: string;
  ariaLabel?: string;
  onChartReady?: (chart: echarts.ECharts | null) => void;
}

export const EChartBox: React.FC<EChartBoxProps> = ({
  option,
  className = "w-full h-56",
  ariaLabel,
  onChartReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el);
    chartRef.current = chart;
    onChartReady?.(chart);

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      onChartReady?.(null);
      chart.dispose();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (chartRef.current) {
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      chartRef.current.setOption(
        {
          animation: !reducedMotion,
          animationDuration: 620,
          animationDurationUpdate: 360,
          animationEasing: "cubicOut",
          ...option,
        },
        { notMerge: true },
      );
    }
  }, [option]);

  return <div ref={containerRef} className={className} role="img" aria-label={ariaLabel || "Energy chart"} />;
};
