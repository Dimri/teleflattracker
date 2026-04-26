import TopBar from "@/components/layout/TopBar";
import { fetchListings } from "@/services/api";
import { Listing } from "@/types";
import { AxisBottom, AxisLeft } from "@visx/axis";
import { curveMonotoneX } from "@visx/curve";
import { localPoint } from "@visx/event";
import { LinearGradient } from "@visx/gradient";
import { GridRows } from "@visx/grid";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { scaleBand, scaleLinear, scaleOrdinal } from "@visx/scale";
import { AreaClosed, Bar, LinePath, Pie } from "@visx/shape";
import { TooltipWithBounds as _TooltipWithBounds, defaultStyles, useTooltip } from "@visx/tooltip";
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Clock,
  Home,
  IndianRupee,
  MapPin,
  TrendingUp,
  Users,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TooltipWithBounds = _TooltipWithBounds as any;

/* ────────── helpers ────────── */
const formatCurrency = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/* title-case helper: "non-master" → "Non-Master", "female" → "Female" */
const titleCase = (s: string) =>
  s.replace(/\b\w/g, (c) => c.toUpperCase());

const CHART_COLORS = [
  "#e8793b", "#d66a2e", "#2da44e", "#0969da", "#8250df", "#bf8700",
];

const AVATAR_COLORS = [
  "#e8793b", "#2da44e", "#0969da", "#8250df", "#bf8700", "#cf222e",
];

const tooltipStyles = {
  ...defaultStyles,
  background: "var(--bg-card)",
  border: "1px solid var(--border-secondary)",
  borderRadius: "6px",
  padding: "0.45rem 0.7rem",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  color: "var(--text-primary)",
  fontSize: "0.75rem",
  fontWeight: 600,
  lineHeight: 1.4,
};

const gridColor = "rgba(140,120,90,0.1)";
const axisColor = "var(--text-tertiary)";

const tickLabelProps = () =>
  ({ fill: axisColor, fontSize: 10, fontFamily: "inherit", textAnchor: "middle" as const });
const leftTickLabelProps = () =>
  ({ fill: axisColor, fontSize: 10, fontFamily: "inherit", textAnchor: "end" as const, dx: "-0.3em", dy: "0.3em" });

const timeAgo = (dateStr: string | null) => {
  if (!dateStr) return "—";
  const now = new Date();
  const then = new Date(dateStr);
  const diff = Math.floor((now.getTime() - then.getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}hr ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

/* ────────── Progress Bar ────────── */
const ProgressBar: React.FC<{ filled: number; total: number }> = ({ filled, total }) => (
  <div className="progress-bar" style={{ height: 6 }}>
    {Array.from({ length: total }, (_, i) => (
      <div key={i} className={`progress-segment ${i < filled ? "progress-segment-filled" : "progress-segment-empty"}`} />
    ))}
  </div>
);

/* ────────── Pipeline Card ────────── */
const PipelineCard: React.FC<{ listing: Listing; index: number; onClick: () => void }> = ({ listing, index, onClick }) => {
  const avatarColor = AVATAR_COLORS[index % AVATAR_COLORS.length];
  const initials = listing.author
    ? listing.author.split(" ").map((w) => w[0]).join("").substring(0, 2).toUpperCase()
    : "?";

  return (
    <div className="pipeline-card" onClick={onClick} style={{ padding: "0.85rem 1rem", minWidth: 250 }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.6rem" }}>
        <div className="avatar avatar-sm" style={{ background: avatarColor }}>{initials}</div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--text-primary)", lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {listing.address || "Location not specified"}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", fontSize: "0.72rem", color: "var(--text-secondary)", marginBottom: "0.55rem" }}>
        <span style={{ display: "flex", alignItems: "center", gap: "0.2rem", fontWeight: 600, color: "var(--text-primary)" }}>
          <IndianRupee size={11} />
          {(listing.rent ?? 0) > 0 ? formatCurrency(listing.rent!) : "—"}
        </span>
        <span>{listing.bhk ? `${listing.bhk} BHK` : "—"}</span>
        <span>{listing.furnished ? titleCase(listing.furnished.replace(/_/g, " ")) : "N/A"}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid var(--border-primary)", paddingTop: "0.45rem" }}>
        <span style={{ display: "flex", alignItems: "center", gap: "0.2rem", fontSize: "0.68rem", color: "var(--text-tertiary)" }}>
          <Clock size={10} /> {timeAgo(listing.created_at)}
          {listing.sharing && (
            <span style={{ marginLeft: "0.35rem", display: "flex", alignItems: "center", gap: "0.15rem" }}>
              <Users size={10} /> Sharing
            </span>
          )}
        </span>
        <div style={{ display: "flex", gap: "0.2rem" }}>
          {listing.gender && (
            <span className={`badge ${listing.gender?.toLowerCase() === "male" ? "badge-info" : listing.gender?.toLowerCase() === "female" ? "badge-purple" : "badge-success"}`}
              style={{ fontSize: "0.55rem", padding: "0.1rem 0.35rem" }}>{titleCase(listing.gender)}</span>
          )}
        </div>
      </div>
    </div>
  );
};

/* ────────── Reusable visx charts ────────── */

const AreaChartVisx: React.FC<{
  data: Array<{ label: string; value: number }>;
  height: number; color: string; gradientId: string;
}> = ({ data, height, color, gradientId }) => {
  const { tooltipData, tooltipLeft, tooltipTop, tooltipOpen, showTooltip, hideTooltip } =
    useTooltip<{ label: string; value: number }>();

  return (
    <ParentSize>
      {({ width }) => {
        if (width <= 0) return null;
        const margin = { top: 5, right: 10, bottom: 28, left: 30 };
        const innerW = width - margin.left - margin.right;
        const innerH = height - margin.top - margin.bottom;
        if (innerW <= 0 || innerH <= 0) return null;

        const xScale = scaleBand({ domain: data.map((d) => d.label), range: [0, innerW], padding: 0.1 });
        const yMin = Math.min(...data.map((d) => d.value));
        const yMax = Math.max(...data.map((d) => d.value));
        const yScale = scaleLinear({ domain: [yMin * 0.85, yMax * 1.05], range: [innerH, 0], nice: true });

        const getX = (d: { label: string }) => (xScale(d.label) || 0) + xScale.bandwidth() / 2;
        const getY = (d: { value: number }) => yScale(d.value);

        return (
          <div style={{ position: "relative" }}>
            <svg width={width} height={height}>
              <LinearGradient id={gradientId} from={color} to={color} fromOpacity={0.2} toOpacity={0.02} />
              <Group left={margin.left} top={margin.top}>
                <GridRows scale={yScale} width={innerW} stroke={gridColor} strokeDasharray="3,3" />
                <AreaClosed data={data} x={getX} y={getY} yScale={yScale} curve={curveMonotoneX} fill={`url(#${gradientId})`} />
                <LinePath data={data} x={getX} y={getY} curve={curveMonotoneX} stroke={color} strokeWidth={2} />
                {data.map((d, i) => (
                  <circle key={i} cx={getX(d)} cy={getY(d)} r={12} fill="transparent"
                    onMouseMove={(e) => { const pt = localPoint(e) || { x: 0, y: 0 }; showTooltip({ tooltipData: d, tooltipLeft: pt.x, tooltipTop: pt.y }); }}
                    onMouseLeave={() => hideTooltip()} />
                ))}
                {tooltipOpen && tooltipData && <circle cx={getX(tooltipData)} cy={getY(tooltipData)} r={4} fill={color} stroke="#fff" strokeWidth={2} />}
                <AxisBottom scale={xScale} top={innerH} hideTicks hideAxisLine tickLabelProps={tickLabelProps} />
                <AxisLeft scale={yScale} hideTicks hideAxisLine tickLabelProps={leftTickLabelProps} />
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

const BarChartVisx: React.FC<{
  data: Array<{ label: string; value: number }>; height: number;
  colorFn?: (d: { label: string; value: number }, i: number) => string;
}> = ({ data, height, colorFn }) => {
  const { tooltipData, tooltipLeft, tooltipTop, tooltipOpen, showTooltip, hideTooltip } =
    useTooltip<{ label: string; value: number }>();

  return (
    <ParentSize>
      {({ width }) => {
        if (width <= 0) return null;
        const margin = { top: 5, right: 10, bottom: 28, left: 40 };
        const innerW = width - margin.left - margin.right;
        const innerH = height - margin.top - margin.bottom;
        if (innerW <= 0 || innerH <= 0) return null;

        const xScale = scaleBand({ domain: data.map((d) => d.label), range: [0, innerW], padding: 0.35 });
        const yScale = scaleLinear({ domain: [0, Math.max(...data.map((d) => d.value))], range: [innerH, 0], nice: true });
        const getColor = colorFn || ((_: { label: string; value: number }, i: number) => CHART_COLORS[i % CHART_COLORS.length]);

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
                    <Bar key={d.label} x={barX} y={barY} width={barW} height={barH}
                      fill={getColor(d, i)} rx={6}
                      onMouseMove={(e) => { const pt = localPoint(e) || { x: 0, y: 0 }; showTooltip({ tooltipData: d, tooltipLeft: pt.x, tooltipTop: pt.y }); }}
                      onMouseLeave={() => hideTooltip()} />
                  );
                })}
                <AxisBottom scale={xScale} top={innerH} hideTicks hideAxisLine tickLabelProps={tickLabelProps} />
                <AxisLeft scale={yScale} hideTicks hideAxisLine tickLabelProps={leftTickLabelProps} />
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

const DonutChartVisx: React.FC<{
  data: Array<{ name: string; value: number }>; height: number;
  colors?: string[]; innerRadiusRatio?: number;
}> = ({ data, height, colors, innerRadiusRatio = 0.55 }) => {
  const { tooltipData, tooltipLeft, tooltipTop, tooltipOpen, showTooltip, hideTooltip } =
    useTooltip<{ name: string; value: number }>();
  const colorScale = scaleOrdinal({ domain: data.map((d) => d.name), range: colors || CHART_COLORS });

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
                <Pie data={data} pieValue={(d) => d.value} outerRadius={radius} innerRadius={innerRadius} padAngle={0.03} cornerRadius={3}>
                  {(pie) => pie.arcs.map((arc) => (
                    <g key={arc.data.name}
                      onMouseMove={(e) => { const pt = localPoint(e) || { x: 0, y: 0 }; showTooltip({ tooltipData: arc.data, tooltipLeft: pt.x, tooltipTop: pt.y }); }}
                      onMouseLeave={() => hideTooltip()}>
                      <path d={pie.path(arc) || ""} fill={colorScale(arc.data.name)}
                        style={{ transition: "opacity 0.15s" }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.8")}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")} />
                    </g>
                  ))}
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

/* ────────── Main Component ────────── */
const Overview: React.FC = () => {
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings()
      .then((data: Listing[]) => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  /* ── derived stats ── */
  const stats = useMemo(() => {
    if (!listings.length) return null;
    const rents = listings.map((m) => m.rent ?? 0).filter((r) => r > 0);
    const avgRent = rents.length ? Math.round(rents.reduce((a, b) => a + b, 0) / rents.length) : 0;
    const deposits = listings.map((m) => m.deposit ?? 0).filter((d) => d > 0);
    const avgDeposit = deposits.length ? Math.round(deposits.reduce((a, b) => a + b, 0) / deposits.length) : 0;
    const sharingCount = listings.filter((m) => m.sharing).length;
    const furnishedCount = listings.filter((m) => (m.furnished || "").toUpperCase() === "FURNISHED").length;
    return {
      totalListings: listings.length, avgRent, avgDeposit,
      sharingPercentage: Math.round((sharingCount / listings.length) * 100),
      furnishedPercentage: Math.round((furnishedCount / listings.length) * 100),
    };
  }, [listings]);

  const recentListings = useMemo(() =>
    [...listings].sort((a, b) => new Date(b.created_at || "").getTime() - new Date(a.created_at || "").getTime()).slice(0, 6),
  [listings]);

  /* ── chart data ── */
  const bhkDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => { const k = m.bhk ? `${m.bhk} BHK` : "Unknown"; counts[k] = (counts[k] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name));
  }, [listings]);

  const furnishDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => { const k = m.furnished ? titleCase(m.furnished.replace(/_/g, " ")) : "Unknown"; counts[k] = (counts[k] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [listings]);

  const listingsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((m) => { const d = m.created_at?.split("T")[0]; if (d) counts[d] = (counts[d] || 0) + 1; });
    return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)).slice(-14)
      .map(([date, count]) => ({
        label: new Date(date).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
        value: count,
      }));
  }, [listings]);

  const rentByBHK = useMemo(() => {
    const groups: Record<string, number[]> = {};
    listings.forEach((m) => {
      const rent = m.rent ?? 0;
      if (rent <= 0) return;
      const k = m.bhk ? `${m.bhk} BHK` : "Unknown";
      if (!groups[k]) groups[k] = [];
      groups[k].push(rent);
    });
    return Object.entries(groups)
      .map(([name, rents]) => ({ label: name, value: Math.round(rents.reduce((a, b) => a + b, 0) / rents.length) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [listings]);

  if (loading) {
    return (
      <>
        <TopBar title="Rental Pipeline" subtitle="Track active listings and market trends"
          breadcrumbs={[{ label: "FlatTracker", href: "/" }, { label: "Overview" }]} />
        <div style={{ padding: "1.25rem 1.5rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem" }}>
            {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 72 }} />)}
          </div>
          <div className="skeleton" style={{ height: 140, marginTop: "0.75rem" }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.75rem", marginTop: "0.75rem" }}>
            {[1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 200 }} />)}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title="Rental Pipeline" subtitle="Track active listings and market trends."
        breadcrumbs={[{ label: "FlatTracker", href: "/" }, { label: "Overview" }]} />
      <div className="page-enter" style={{ padding: "1rem 1.5rem 1.5rem" }}>
        {/* ── Stats Row ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem", marginBottom: "1.25rem" }}>
          {[
            { label: "Total Listings", value: stats?.totalListings ?? 0, icon: Building2, change: "+12%", up: true, color: "#e8793b" },
            { label: "Average Rent", value: formatCurrency(stats?.avgRent ?? 0), icon: IndianRupee, change: "+5%", up: true, color: "#2da44e" },
            { label: "Avg Deposit", value: formatCurrency(stats?.avgDeposit ?? 0), icon: Home, change: "-3%", up: false, color: "#bf8700" },
            { label: "Sharing Available", value: `${stats?.sharingPercentage ?? 0}%`, icon: Users, change: "+2%", up: true, color: "#0969da" },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="stat-card" style={{ padding: "0.85rem 1rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.35rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <Icon size={16} style={{ color: stat.color }} />
                    <span style={{ fontSize: "0.7rem", color: "var(--text-tertiary)", fontWeight: 500 }}>{stat.label}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.15rem", fontSize: "0.65rem", fontWeight: 600, color: stat.up ? "var(--success)" : "var(--danger)" }}>
                    {stat.up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                    {stat.change}
                  </div>
                </div>
                <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--text-primary)", letterSpacing: "-0.02em", lineHeight: 1.1 }}>{stat.value}</div>
              </div>
            );
          })}
        </div>

        {/* ── Pipeline Section ── */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.4rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="section-header section-header-orange"><MapPin size={13} /> Recent Listings</span>
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)" }}>{recentListings.length} / {listings.length}</span>
            <span style={{ display: "flex", alignItems: "center", gap: "0.15rem", fontSize: "0.68rem", color: "var(--success)", fontWeight: 600 }}>
              <TrendingUp size={11} /> +{Math.min(recentListings.length, 5)}
            </span>
          </div>
          <button className="btn btn-ghost" style={{ fontSize: "0.72rem", padding: "0.35rem 0.75rem" }} onClick={() => navigate("/listings")}>
            View all →
          </button>
        </div>

        <ProgressBar filled={Math.min(recentListings.length, listings.length)} total={Math.min(20, listings.length || 20)} />

        <div className="scroll-container" style={{ marginTop: "0.6rem", marginBottom: "1.25rem" }}>
          {recentListings.map((msg, i) => (
            <PipelineCard key={msg.id} listing={msg} index={i} onClick={() => navigate(`/listings/${msg.id}`)} />
          ))}
        </div>

        {/* ── Charts Row 1 ── */}
        <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
          {/* Listings over time */}
          <div className="chart-container" style={{ padding: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
              <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)" }}>Listings Over Time</h3>
              <span style={{ fontSize: "0.65rem", color: "var(--accent-primary)", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.2rem" }}>
                <TrendingUp size={11} /> Last 14d
              </span>
            </div>
            <div style={{ height: 160 }}>
              <AreaChartVisx data={listingsByDate} height={160} color="#e8793b" gradientId="areaGrad-overview" />
            </div>
          </div>

          {/* Furnish distribution */}
          <div className="chart-container" style={{ padding: "1rem" }}>
            <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.65rem" }}>Furnishing Status</h3>
            <div style={{ height: 130 }}>
              <DonutChartVisx data={furnishDistribution} height={130} />
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.25rem" }}>
              {furnishDistribution.map((entry, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: CHART_COLORS[i % CHART_COLORS.length], display: "inline-block" }} />
                  <span style={{ fontSize: "0.62rem", color: "var(--text-secondary)" }}>{entry.name} ({entry.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Charts Row 2 ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          {/* Avg Rent by BHK */}
          <div className="chart-container" style={{ padding: "1rem" }}>
            <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.65rem" }}>Avg Rent by BHK</h3>
            <div style={{ height: 160 }}>
              <BarChartVisx data={rentByBHK} height={160} />
            </div>
          </div>

          {/* BHK Distribution */}
          <div className="chart-container" style={{ padding: "1rem" }}>
            <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.65rem" }}>BHK Distribution</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
              <div style={{ height: 150 }}>
                <DonutChartVisx data={bhkDistribution} height={150} innerRadiusRatio={0.45} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: "0.4rem" }}>
                {bhkDistribution.map((d, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: CHART_COLORS[i % CHART_COLORS.length], display: "inline-block" }} />
                      <span style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>{d.name}</span>
                    </div>
                    <span style={{ fontSize: "0.68rem", fontWeight: 600, color: "var(--text-primary)" }}>{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Overview;
