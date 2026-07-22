import ReactECharts from "echarts-for-react";

interface LineChartProps {
  categories: string[];
  series: Array<{ name: string; data: number[]; color?: string }>;
  height?: number;
  yAxisName?: string;
}

export function LineChart({ categories, series, height = 260, yAxisName }: LineChartProps) {
  const option = {
    tooltip: { trigger: "axis" },
    legend: series.length > 1 ? { top: 0, textStyle: { fontSize: 11 } } : undefined,
    grid: { left: 48, right: 16, top: series.length > 1 ? 32 : 16, bottom: 28 },
    xAxis: { type: "category", data: categories, boundaryGap: false, axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", name: yAxisName, nameTextStyle: { fontSize: 10 }, axisLabel: { fontSize: 10 } },
    series: series.map((s) => ({
      name: s.name,
      data: s.data,
      type: "line",
      smooth: true,
      symbol: "none",
      itemStyle: s.color ? { color: s.color } : undefined,
      areaStyle: series.length === 1 ? { opacity: 0.12 } : undefined,
    })),
  };

  return <ReactECharts option={option} style={{ height }} notMerge />;
}
