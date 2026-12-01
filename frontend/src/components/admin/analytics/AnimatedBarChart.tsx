"use client";

export interface AnimatedBarChartItem {
  label: string;
  value: number;
}

interface AnimatedBarChartProps {
  title: string;
  description?: string;
  data: AnimatedBarChartItem[];
  valueFormatter?: (value: number) => string;
  emptyMessage?: string;
}

export default function AnimatedBarChart({
  title,
  description,
  data,
  valueFormatter = (value) => value.toLocaleString(),
  emptyMessage = "No chart data available.",
}: AnimatedBarChartProps) {
  const safeData = data.filter(
    (item) => Number.isFinite(item.value) && item.value >= 0,
  );
  const maximum = Math.max(1, ...safeData.map((item) => item.value));

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}
      </div>

      {safeData.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-4">
          {safeData.map((item, index) => {
            const percentage = (item.value / maximum) * 100;

            return (
              <div key={`${item.label}-${index}`}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-gray-600 dark:text-gray-300">
                    {item.label}
                  </span>
                  <strong className="shrink-0 tabular-nums text-gray-900 dark:text-white">
                    {valueFormatter(item.value)}
                  </strong>
                </div>

                <div
                  className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
                  role="progressbar"
                  aria-label={item.label}
                  aria-valuenow={item.value}
                  aria-valuemin={0}
                  aria-valuemax={maximum}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500"
                    style={{
                      width: `${percentage}%`,
                      transformOrigin: "left",
                      animation: "noptrix-chart-grow 900ms cubic-bezier(0.22, 1, 0.36, 1) both",
                      animationDelay: `${Math.min(index * 70, 700)}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style jsx>{`
        @keyframes noptrix-chart-grow {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          div[role="progressbar"] > div {
            animation: none !important;
          }
        }
      `}</style>
    </section>
  );
}
