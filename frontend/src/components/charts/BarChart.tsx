import ReactECharts from "echarts-for-react";

interface BarChartProps {
  categories: string[];
  data: number[];
  colors?: string[];
  height?: number;
}

export function BarChart({ categories, data, colors, height = 220 }: BarChartProps) {
  const option = {
    tooltip: { trigger: "axis" },
    grid: { left: 48, right: 16, top: 16, bottom: 28 },
    xAxis: { type: "category", data: categories, axisLabel: { fontSize: 10 } },
    yAxis: { type: "value", axisLabel: { fontSize: 10 } },
    series: [
      {
        data: colors ? data.map((value, i) => ({ value, itemStyle: { color: colors[i % colors.length] } })) : data,
        type: "bar",
        barMaxWidth: 36,
      },
    ],
  };

  return <ReactECharts option={option} style={{ height }} notMerge />;
}
