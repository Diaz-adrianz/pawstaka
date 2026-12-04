import { useState } from 'react';
import type { ReportSummary } from '../types/report.type';

function formatShortDate(dateStr: string) {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

function ReportLoanTrendsChart({
  data,
  isLoading,
}: {
  data?: ReportSummary['loanTrends'];
  isLoading?: boolean;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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

  const width = 640;
  const height = 240;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(
    ...data.flatMap((d) => [d.borrowed, d.returned]),
    1,
  );
  const yMax = Math.ceil(maxVal);

  const getX = (index: number) => {
    if (data.length === 1) return padLeft + chartW / 2;
    return padLeft + (index / (data.length - 1)) * chartW;
  };

  const getY = (val: number) => {
    return padTop + chartH - (val / yMax) * chartH;
  };

  const borrowedPoints = data
    .map((d, i) => `${getX(i)},${getY(d.borrowed)}`)
    .join(' ');
  const returnedPoints = data
    .map((d, i) => `${getX(i)},${getY(d.returned)}`)
    .join(' ');

  const yTicks = Array.from(new Set([0, Math.round(yMax / 2), yMax]));
  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="size-2.5 rounded-full bg-primary" />
            Peminjaman (Borrowed)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="size-2.5 rounded-full bg-emerald-500" />
            Pengembalian (Returned)
          </span>
        </div>
        {hoveredIndex !== null && data[hoveredIndex] && (
          <div className="rounded-md border bg-muted/50 px-2.5 py-1 text-xs">
            <span className="font-medium">{data[hoveredIndex].date}</span>
            {' · '}
            <span>Borrowed: {data[hoveredIndex].borrowed}</span>
            {' · '}
            <span>Returned: {data[hoveredIndex].returned}</span>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-60 w-full overflow-visible"
          role="img"
          aria-label="Line chart tren peminjaman dan pengembalian"
        >
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-border"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-muted-foreground text-[11px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {data.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-primary"
                points={borrowedPoints}
              />
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={returnedPoints}
              />
            </>
          )}

          {data.map((d, i) => {
            const x = getX(i);
            const yBorrowed = getY(d.borrowed);
            const yReturned = getY(d.returned);
            const showLabel = i % labelStep === 0 || i === data.length - 1;

            return (
              <g
                key={d.date}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {hoveredIndex === i && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + chartH}
                    stroke="currentColor"
                    className="text-muted-foreground/40"
                    strokeDasharray="2 2"
                  />
                )}
                <circle
                  cx={x}
                  cy={yBorrowed}
                  r={hoveredIndex === i ? 5 : 3.5}
                  className="fill-primary"
                />
                <circle
                  cx={x}
                  cy={yReturned}
                  r={hoveredIndex === i ? 5 : 3.5}
                  fill="#10b981"
                />
                {showLabel && (
                  <text
                    x={x}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {formatShortDate(d.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export { ReportLoanTrendsChart };
