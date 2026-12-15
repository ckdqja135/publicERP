// 차트·통계 지표 템플릿의 공개 진입점.
export type { SalesRecord, ChartSeries, ChartColor } from './types'
export { niceTicks, axisFormatter, formatCompactNumber, formatCompactWon, formatPercent, formatChange, changeRatio } from './scale'
export {
  reportPeriods,
  reportBuckets,
  prepareRecords,
  buildSalesReport,
  channelOrder,
  goalAttainment,
  type ReportPeriod,
  type SalesReport,
} from './report'
export { ChartCard, ChartTable, Legend, chartColor, type ChartCardProps, type LegendItem } from './ChartCard'
export { LineChart, type LineChartProps } from './LineChart'
export { BarChart, type BarChartProps } from './BarChart'
export { StatTile, Sparkline, type StatTileProps } from './StatTile'
export { RankedBars, type RankedBarsProps } from './RankedBars'
export { ShareBar, type ShareBarProps } from './ShareBar'
export { Meter, type MeterProps } from './Meter'
export { Heatmap, type HeatmapProps } from './Heatmap'
export { ReportPage, type ReportPageProps } from './ReportPage'
export { createMockSales, mockMonthlyTargets, mockSalesChannels } from './mockSales'
