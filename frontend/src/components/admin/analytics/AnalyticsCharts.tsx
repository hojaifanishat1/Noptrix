"use client";

import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export interface AnalyticsDatum {
  label: string;
  value: number;
}

const COLORS = [
  "#2563eb",
  "#7c3aed",
  "#0891b2",
  "#16a34a",
  "#d97706",
  "#dc2626",
  "#db2777",
  "#64748b",
  "#0d9488",
  "#9333ea",
];

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="noptrix-chart-card min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}
      </div>
      <div className="h-[280px] w-full">
        {children}
      </div>
    </section>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-gray-500">
      No chart data available.
    </div>
  );
}

function validData(data: AnalyticsDatum[]) {
  return data.filter(
    (item) =>
      Number.isFinite(item.value) &&
      item.value >= 0,
  );
}

export function AnimatedBarGraph({
  title,
  description,
  data,
}: {
  title: string;
  description?: string;
  data: AnalyticsDatum[];
}) {
  const rows = validData(data);

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <EmptyChart />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            margin={{ top: 12, right: 12, left: -16, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              interval={0}
              angle={-18}
              textAnchor="end"
              height={55}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar
              dataKey="value"
              name="Count"
              radius={[7, 7, 0, 0]}
              isAnimationActive
              animationDuration={1000}
            >
              {rows.map((item, index) => (
                <Cell
                  key={`${item.label}-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function AnimatedLineGraph({
  title,
  description,
  data,
}: {
  title: string;
  description?: string;
  data: AnalyticsDatum[];
}) {
  const rows = validData(data);

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <EmptyChart />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={rows}
            margin={{ top: 12, right: 16, left: -12, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="value"
              name="Value"
              stroke="#2563eb"
              strokeWidth={3}
              dot={{ r: 3 }}
              activeDot={{ r: 6 }}
              isAnimationActive
              animationDuration={1200}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function AnimatedAreaGraph({
  title,
  description,
  data,
}: {
  title: string;
  description?: string;
  data: AnalyticsDatum[];
}) {
  const rows = validData(data);

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <EmptyChart />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={rows}
            margin={{ top: 12, right: 16, left: -12, bottom: 8 }}
          >
            <defs>
              <linearGradient id="noptrixAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="value"
              name="Records"
              stroke="#2563eb"
              strokeWidth={2.5}
              fill="url(#noptrixAreaFill)"
              isAnimationActive
              animationDuration={1200}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function AnimatedDonutChart({
  title,
  description,
  data,
}: {
  title: string;
  description?: string;
  data: AnalyticsDatum[];
}) {
  const rows = validData(data).filter((item) => item.value > 0);

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <EmptyChart />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="48%"
              innerRadius={62}
              outerRadius={100}
              paddingAngle={3}
              cornerRadius={5}
              isAnimationActive
              animationDuration={1100}
            >
              {rows.map((item, index) => (
                <Cell
                  key={`${item.label}-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      )}
      {rows.length > 0 && (
        <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2">
          {rows.map((item, index) => (
            <span
              key={`${item.label}-${index}`}
              className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              {item.label}: {item.value.toLocaleString()}
            </span>
          ))}
        </div>
      )}
    </ChartCard>
  );
}
