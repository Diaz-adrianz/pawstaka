import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import type { ReportSummary } from '../types/report.type';

function formatShortDate(dateStr: string) {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

const chartConfig = {
  borrowed: {
    label: 'Peminjaman (Borrowed)',
    color: 'var(--chart-1)',
  },
  returned: {
    label: 'Pengembalian (Returned)',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

function ReportLoanTrendsChart({
  data,
  isLoading,
}: {
  data?: ReportSummary['loanTrends'];
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Loading loan & return trends...
      </div>
    );
  }

  if (!data?.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No loan or return trend data in this date range.
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="min-h-[240px] w-full">
      <LineChart
        accessibilityLayer
        data={data}
        margin={{ top: 12, right: 12, left: -16, bottom: 0 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={formatShortDate}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="dot" />}
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Line
          dataKey="borrowed"
          type="monotone"
          stroke="var(--color-borrowed)"
          strokeWidth={2}
          dot={{ fill: 'var(--color-borrowed)', r: 3.5 }}
          activeDot={{ r: 5 }}
        />
        <Line
          dataKey="returned"
          type="monotone"
          stroke="var(--color-returned)"
          strokeWidth={2}
          dot={{ fill: 'var(--color-returned)', r: 3.5 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ChartContainer>
  );
}

export { ReportLoanTrendsChart };
