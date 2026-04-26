import TopBar from "@/components/layout/TopBar";
import { fetchListings } from "@/services/api";
import { Listing } from "@/types";
import { AxisBottom, AxisLeft } from "@visx/axis";

import { localPoint } from "@visx/event";

import { GridColumns, GridRows } from "@visx/grid";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { scaleBand, scaleLinear, scaleOrdinal } from "@visx/scale";
import { Bar, Pie } from "@visx/shape";
import { TooltipWithBounds as _TooltipWithBounds, defaultStyles, useTooltip } from "@visx/tooltip";
import React, { useEffect, useMemo, useState } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TooltipWithBounds = _TooltipWithBounds as any;

const COLORS = [
  "#e8793b", "#2da44e", "#0969da", "#8250df", "#bf8700",
  "#cf222e", "#d4773e", "#57ab5a", "#539bf5", "#986ee2",
];

/* title-case helper: "non-master" → "Non-Master", "female" → "Female" */
const titleCase = (s: string) =>
  s.replace(/\b\w/g, (c) => c.toUpperCase());

const tooltipStyles = {
  ...defaultStyles,
  background: "var(--bg-card)",
  border: "1px solid var(--border-secondary)",
  borderRadius: "6px",
  padding: "0.5rem 0.75rem",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  color: "var(--text-primary)",
  fontSize: "0.75rem",
  fontWeight: 600,
  lineHeight: 1.4,
};

const axisColor = "var(--text-tertiary)";
const gridColor = "rgba(140,120,90,0.1)";

const tickLabelProps = () =>
  ({ fill: axisColor, fontSize: 10, fontFamily: "inherit", textAnchor: "middle" as const });
const leftTickLabelProps = () =>
  ({ fill: axisColor, fontSize: 10, fontFamily: "inherit", textAnchor: "end" as const, dx: "-0.3em", dy: "0.3em" });

/* ── Compact legend ── */
const ChartLegend: React.FC<{
  items: Array<{ name: string; color: string; value?: number }>;
}> = ({ items }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem 0.7rem", marginTop: "0.4rem" }}>
    {items.map((item, i) => (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: item.color, display: "inline-block", flexShrink: 0 }} />
        <span style={{ fontSize: "0.65rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
          {item.name}
          {item.value !== undefined && <span style={{ fontWeight: 600, marginLeft: "0.15rem" }}>({item.value})</span>}
        </span>
      </div>
    ))}
  </div>
);

/* ── Chart card wrapper ── */
const ChartCard: React.FC<{
  title: string; subtitle?: string; children: React.ReactNode; style?: React.CSSProperties;
}> = ({ title, subtitle, children, style }) => (
  <div className="chart-container" style={{ padding: "0.9rem 1rem", ...style }}>
    <div style={{ marginBottom: "0.5rem" }}>
      <h3 style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>{title}</h3>
      {subtitle && <p style={{ fontSize: "0.62rem", color: "var(--text-tertiary)", marginTop: "0.1rem" }}>{subtitle}</p>}
    </div>
    {children}
  </div>
);

/* ── Bar Chart Component ── */
const BarChartVisx: React.FC<{
  data: Array<{ label: string; value: number }>;
  height: number;
  colorFn?: (d: { label: string; value: number }, i: number) => string;
  horizontal?: boolean;
  formatTick?: (v: number) => string;
}> = ({ data, height, colorFn, horizontal = false, formatTick }) => {
  const { tooltipData, tooltipLeft, tooltipTop, tooltipOpen, showTooltip, hideTooltip } =
    useTooltip<{ label: string; value: number }>();

  return (
    <ParentSize>
      {({ width }) => {
        if (width <= 0) return null;
        const margin = horizontal
          ? { top: 5, right: 15, bottom: 5, left: 95 }
          : { top: 5, right: 10, bottom: 28, left: 35 };
        const innerW = width - margin.left - margin.right;
        const innerH = height - margin.top - margin.bottom;
        if (innerW <= 0 || innerH <= 0) return null;

        const getColor = colorFn || ((_: { label: string; value: number }, i: number) => COLORS[i % COLORS.length]);

        if (horizontal) {
          const yScale = scaleBand({ domain: data.map((d) => d.label), range: [0, innerH], padding: 0.35 });
          const xScale = scaleLinear({ domain: [0, Math.max(...data.map((d) => d.value))], range: [0, innerW], nice: true });

          return (
            <div style={{ position: "relative" }}>
              <svg width={width} height={height}>
                <Group left={margin.left} top={margin.top}>
                  <GridColumns scale={xScale} height={innerH} stroke={gridColor} strokeDasharray="3,3" />
                  {data.map((d, i) => {
                    const barW = xScale(d.value);
                    const barY = yScale(d.label) || 0;
                    const barH = yScale.bandwidth();
                    return (
                      <Bar
                        key={d.label}
                        x={0} y={barY} width={barW} height={barH}
                        fill={getColor(d, i)} rx={4}
                        onMouseMove={(e) => {
                          const pt = localPoint(e) || { x: 0, y: 0 };
                          showTooltip({ tooltipData: d, tooltipLeft: pt.x, tooltipTop: pt.y });
                        }}
                        onMouseLeave={() => hideTooltip()}
                      />
                    );
                  })}
                  <AxisLeft scale={yScale} hideTicks hideAxisLine tickLabelProps={() => ({ ...leftTickLabelProps(), fontSize: 9 })} />
                </Group>
              </svg>
              {tooltipOpen && tooltipData && (
                <TooltipWithBounds left={tooltipLeft} top={tooltipTop} style={tooltipStyles}>
                  <div style={{ color: "var(--text-secondary)", fontSize: "0.68rem", marginBottom: "0.15rem" }}>{tooltipData.label}</div>
                  <div>{tooltipData.value.toLocaleString()}</div>
                </TooltipWithBounds>
              )}
            </div>
          );
        }

        // Vertical bars
        const xScale = scaleBand({ domain: data.map((d) => d.label), range: [0, innerW], padding: 0.3 });
        const yScale = scaleLinear({ domain: [0, Math.max(...data.map((d) => d.value))], range: [innerH, 0], nice: true });

        return (
          <div style={{ position: "relative" }}>
            <svg width={width} height={height}>
              <Group left={margin.left} top={margin.top}>
                <GridRows scale={yScale} width={innerW} stroke={gridColor} strokeDasharray="3,3" />
                {data.map((d, i) => {
                  const barX = xScale(d.label) || 0;
                  const barW = xScale.bandwidth();
                  const barY = yScale(d.value);
                  const barH = innerH - barY;
                  return (
                    <Bar
                      key={d.label}
                      x={barX} y={barY} width={barW} height={barH}
                      fill={getColor(d, i)} rx={4}
                      onMouseMove={(e) => {
                        const pt = localPoint(e) || { x: 0, y: 0 };
                        showTooltip({ tooltipData: d, tooltipLeft: pt.x, tooltipTop: pt.y });
                      }}
                      onMouseLeave={() => hideTooltip()}
                    />
                  );
                })}
                <AxisBottom scale={xScale} top={innerH} hideTicks hideAxisLine tickLabelProps={tickLabelProps} />
                <AxisLeft scale={yScale} hideTicks hideAxisLine tickLabelProps={leftTickLabelProps}
                  tickFormat={formatTick ? ((v) => formatTick(v as number)) : undefined} />
              </Group>
            </svg>
            {tooltipOpen && tooltipData && (
              <TooltipWithBounds left={tooltipLeft} top={tooltipTop} style={tooltipStyles}>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.68rem", marginBottom: "0.15rem" }}>{tooltipData.label}</div>
                <div>{tooltipData.value.toLocaleString()}</div>
              </TooltipWithBounds>
            )}
          </div>
        );
      }}
    </ParentSize>
  );
};


/* ── Donut/Pie Chart Component ── */
const DonutChartVisx: React.FC<{
  data: Array<{ name: string; value: number }>;
  height: number;
  colors?: string[];
  innerRadiusRatio?: number;
}> = ({ data, height, colors, innerRadiusRatio = 0.55 }) => {
  const { tooltipData, tooltipLeft, tooltipTop, tooltipOpen, showTooltip, hideTooltip } =
    useTooltip<{ name: string; value: number }>();
  const colorScale = scaleOrdinal({
    domain: data.map((d) => d.name),
    range: colors || COLORS,
  });

  return (
    <ParentSize>
      {({ width }) => {
        if (width <= 0) return null;
        const radius = Math.min(width, height) / 2 - 4;
        const innerRadius = radius * innerRadiusRatio;

        return (
          <div style={{ position: "relative" }}>
            <svg width={width} height={height}>
              <Group top={height / 2} left={width / 2}>
                <Pie
                  data={data}
                  pieValue={(d) => d.value}
                  outerRadius={radius}
                  innerRadius={innerRadius}
                  padAngle={0.03}
                  cornerRadius={3}
                >
                  {(pie) =>
                    pie.arcs.map((arc) => (
                      <g key={arc.data.name}
                        onMouseMove={(e) => {
                          const pt = localPoint(e) || { x: 0, y: 0 };
                          showTooltip({ tooltipData: arc.data, tooltipLeft: pt.x, tooltipTop: pt.y });
                        }}
                        onMouseLeave={() => hideTooltip()}
                      >
                        <path d={pie.path(arc) || ""} fill={colorScale(arc.data.name)}
                          style={{ transition: "opacity 0.15s" }}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.8")}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                        />
                      </g>
                    ))
                  }
                </Pie>
              </Group>
            </svg>
            {tooltipOpen && tooltipData && (
              <TooltipWithBounds left={tooltipLeft} top={tooltipTop} style={tooltipStyles}>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.68rem", marginBottom: "0.15rem" }}>{tooltipData.name}</div>
                <div>{tooltipData.value.toLocaleString()}</div>
              </TooltipWithBounds>
            )}
          </div>
        );
      }}
    </ParentSize>
  );
};

/* ────────── Main ────────── */
const Analytics: React.FC = () => {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings()
      .then((data: Listing[]) => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  /* ── Rent distribution histogram ── */
  const rentHistogram = useMemo(() => {
    const buckets: Record<number, { range: string; count: number; sortKey: number }> = {};
    const step = 5000;
    listings.forEach((m) => {
      const rent = m.rent ?? 0;
      if (rent <= 0) return;
      const bucket = Math.floor(rent / step) * step;
      const label = `${(bucket / 1000).toFixed(0)}k`;
      if (!buckets[bucket]) buckets[bucket] = { range: label, count: 0, sortKey: bucket };
      buckets[bucket].count++;
    });
    return Object.values(buckets).sort((a, b) => a.sortKey - b.sortKey).slice(0, 12)
      .map(({ range, count }) => ({ label: range, value: count }));
  }, [listings]);

  /* ── Rent by Furnishing ── */
  const rentByFurnishing = useMemo(() => {
    const groups: Record<string, number[]> = {};
    listings.forEach((m) => {
      const rent = m.rent ?? 0;
      if (rent <= 0) return;
      const key = m.furnished ? titleCase(m.furnished.replace(/_/g, " ")) : "Unknown";
      if (!groups[key]) groups[key] = [];
      groups[key].push(rent);
    });
    return Object.entries(groups)
      .map(([label, rents]) => ({ label, value: Math.round(rents.reduce((a, b) => a + b, 0) / rents.length) }))
      .sort((a, b) => b.value - a.value);
  }, [listings]);

  /* ── Gender Preference ── */
  const genderPreference = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => {
      if (m.gender) {
        const g = titleCase(m.gender);
        counts[g] = (counts[g] || 0) + 1;
      } else {
        counts["Any"] = (counts["Any"] || 0) + 1;
      }
    });
    return Object.entries(counts).sort(([, a], [, b]) => b - a)
      .map(([label, value]) => ({ label, value }));
  }, [listings]);

  /* ── Top areas ── */
  const topAreas = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => {
      const addr = m.address?.trim();
      if (!addr) return;
      const key = addr.split(",")[0].trim().substring(0, 20);
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).sort(([, a], [, b]) => b - a).slice(0, 8)
      .map(([area, count]) => ({ label: area, value: count }));
  }, [listings]);

  /* ── BHK distribution ── */
  const bhkDist = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => { const k = m.bhk ? `${m.bhk} BHK` : "Unknown"; counts[k] = (counts[k] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name));
  }, [listings]);

  /* ── Furnishing breakdown ── */
  const furnishDist = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => { const k = m.furnished ? titleCase(m.furnished.replace(/_/g, " ")) : "Unknown"; counts[k] = (counts[k] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [listings]);

  /* ── Sharing vs Independent ── */
  const sharingDist = useMemo(() => {
    const sharing = listings.filter((m) => m.sharing).length;
    return [{ name: "Sharing", value: sharing }, { name: "Independent", value: listings.length - sharing }];
  }, [listings]);

  /* ── Top restrictions ── */
  const topRestrictions = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => {
      if (Array.isArray(m.restrictions)) {
        m.restrictions.forEach((r: string) => {
          const label = titleCase(r.replace(/_/g, " "));
          counts[label] = (counts[label] || 0) + 1;
        });
      }
    });
    return Object.entries(counts).sort(([, a], [, b]) => b - a).slice(0, 6)
      .map(([name, value]) => ({ label: name, value }));
  }, [listings]);

  /* ── By day of week ── */
  const byDayOfWeek = useMemo(() => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const counts = new Array(7).fill(0);
    listings.forEach((m) => { if (m.created_at) counts[new Date(m.created_at).getDay()]++; });
    return days.map((day, i) => ({ label: day, value: counts[i] }));
  }, [listings]);

  if (loading) {
    return (
      <>
        <TopBar title="Analytics" subtitle="Deep dive into the rental market"
          breadcrumbs={[{ label: "FlatTracker", href: "/" }, { label: "Analytics" }]} />
        <div style={{ padding: "1rem 1.5rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
            {[1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 200 }} />)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 200 }} />)}
          </div>
        </div>
      </>
    );
  }

  const maxDayCount = Math.max(...byDayOfWeek.map((d) => d.value));

  return (
    <>
      <TopBar title="Analytics" subtitle="Deep dive into the rental market"
        breadcrumbs={[{ label: "FlatTracker", href: "/" }, { label: "Analytics" }]} />
      <div className="page-enter" style={{ padding: "1rem 1.5rem 1.5rem" }}>
        {/* ── Row 1: Rent Distribution + Rent Trend ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <ChartCard title="Rent Distribution" subtitle="Listings by rent range">
            <div style={{ height: 170 }}>
              <BarChartVisx data={rentHistogram} height={170} />
            </div>
          </ChartCard>

          <ChartCard title="Rent by Furnishing" subtitle="Avg rent by furnishing type">
            <div style={{ height: 170 }}>
              <BarChartVisx
                data={rentByFurnishing} height={170}
                colorFn={(_, i) => ["#2da44e", "#0969da", "#8250df", "#bf8700"][i % 4]}
                formatTick={(v) => `${(v / 1000).toFixed(0)}k`}
              />
            </div>
          </ChartCard>
        </div>

        {/* ── Row 2: Top Areas + Gender Preference ── */}
        <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <ChartCard title="Top Areas" subtitle="Most listed neighborhoods">
            <div style={{ height: 195 }}>
              <BarChartVisx data={topAreas} height={195} horizontal />
            </div>
          </ChartCard>

          <ChartCard title="Gender Preference" subtitle="Listing gender requirements">
            <div style={{ height: 195 }}>
              <BarChartVisx
                data={genderPreference} height={195}
                colorFn={(_, i) => ["#0969da", "#8250df", "#2da44e", "#e8793b", "#bf8700"][i % 5]}
              />
            </div>
          </ChartCard>
        </div>

        {/* ── Row 3: Pie charts + Activity by Day ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "0.75rem" }}>
          {/* BHK Breakdown */}
          <ChartCard title="BHK Breakdown">
            <div style={{ height: 130 }}>
              <DonutChartVisx data={bhkDist} height={130} />
            </div>
            <ChartLegend items={bhkDist.map((d, i) => ({ name: d.name, color: COLORS[i % COLORS.length], value: d.value }))} />
          </ChartCard>

          {/* Property Type */}
          <ChartCard title="Property Type">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.25rem" }}>
              <div>
                <div style={{ height: 90 }}>
                  <DonutChartVisx data={furnishDist} height={90} innerRadiusRatio={0.5} />
                </div>
                <p style={{ fontSize: "0.6rem", color: "var(--text-tertiary)", textAlign: "center", fontWeight: 600 }}>Furnishing</p>
              </div>
              <div>
                <div style={{ height: 90 }}>
                  <DonutChartVisx data={sharingDist} height={90} colors={["#e8793b", "#2da44e"]} innerRadiusRatio={0.5} />
                </div>
                <p style={{ fontSize: "0.6rem", color: "var(--text-tertiary)", textAlign: "center", fontWeight: 600 }}>Sharing</p>
              </div>
            </div>
            <ChartLegend items={[
              ...furnishDist.map((d, i) => ({ name: d.name, color: COLORS[i % COLORS.length] })),
              { name: "Sharing", color: "#e8793b" },
              { name: "Independent", color: "#2da44e" },
            ]} />
          </ChartCard>

          {/* Top Restrictions */}
          <ChartCard title="Top Restrictions" subtitle="Most common rules">
            <div style={{ height: 140 }}>
              <BarChartVisx
                data={topRestrictions} height={140} horizontal
                colorFn={(_, i) => COLORS[(i + 3) % COLORS.length]}
              />
            </div>
          </ChartCard>

          {/* Activity by Day */}
          <ChartCard title="Activity by Day" subtitle="Weekly posting pattern">
            <div style={{ height: 150 }}>
              <BarChartVisx
                data={byDayOfWeek} height={150}
                colorFn={(d) => d.value === maxDayCount ? "#e8793b" : "rgba(232, 121, 59, 0.3)"}
              />
            </div>
          </ChartCard>
        </div>
      </div>
    </>
  );
};

export default Analytics;
