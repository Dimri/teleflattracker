import TopBar from "@/components/layout/TopBar";
import { fetchListings } from "@/services/api";
import { FilterState, Listing } from "@/types";
import { formatDistanceToNow, parseISO } from "date-fns";
import {
  AlertCircle,
  Ban,
  Beer,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cigarette,
  Drumstick,
  Eye,
  Filter,
  HeartOff,
  RotateCcw,
  ShieldCheck,
  UserX,
} from "lucide-react";
import Slider from "rc-slider";
import "rc-slider/assets/index.css";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

/* ────────── helpers ────────── */
const formatCurrency = (n: number | null | undefined) => {
  const num = Number(n);
  return num > 0 ? `₹${num.toLocaleString("en-IN")}` : "—";
};

const ITEMS_PER_PAGE = 20;

/* normalize "no nonveg" → "NO_NONVEG" */
const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "_");

/* title-case helper: "non-master" → "Non-Master", "female" → "Female" */
const titleCase = (s: string) =>
  s.replace(/\b\w/g, (c) => c.toUpperCase());

/* ────────── Custom Dropdown ────────── */
const FilterDropdown: React.FC<{
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}> = ({ label, value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedLabel = options.find((o) => o.value === value)?.label || label;
  const isActive = value !== "";

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.35rem",
          height: 32,
          padding: "0 0.65rem",
          fontSize: "0.73rem",
          fontWeight: isActive ? 600 : 500,
          color: isActive ? "var(--accent-primary)" : "var(--text-secondary)",
          background: isActive ? "var(--accent-soft)" : "var(--bg-card)",
          border: `1px solid ${isActive ? "var(--accent-soft-border)" : "var(--border-secondary)"}`,
          borderRadius: "var(--radius-md)",
          cursor: "pointer",
          whiteSpace: "nowrap",
          transition: "all 0.15s ease",
          boxShadow: "0 1px 2px rgba(140, 120, 90, 0.06)",
        }}
      >
        {isActive ? selectedLabel : label}
        <ChevronDown
          size={11}
          style={{
            transition: "transform 0.15s",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            opacity: 0.6,
          }}
        />
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            minWidth: "100%",
            width: "max-content",
            background: "#fff",
            border: "1px solid var(--border-secondary)",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 8px 24px rgba(140, 120, 90, 0.12), 0 2px 6px rgba(140, 120, 90, 0.08)",
            zIndex: 50,
            padding: "0.25rem",
            animation: "fadeIn 0.12s ease",
          }}
        >
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                padding: "0.4rem 0.6rem",
                fontSize: "0.73rem",
                fontWeight: value === opt.value ? 600 : 400,
                color: value === opt.value ? "var(--accent-primary)" : "var(--text-primary)",
                background: value === opt.value ? "var(--accent-soft)" : "transparent",
                borderRadius: "var(--radius-sm)",
                cursor: "pointer",
                transition: "background 0.1s",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={(e) => {
                if (value !== opt.value)
                  (e.currentTarget as HTMLDivElement).style.background = "var(--bg-card-hover)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.background =
                  value === opt.value ? "var(--accent-soft)" : "transparent";
              }}
            >
              <span>{opt.label}</span>
              {value === opt.value && (
                <span style={{ fontSize: "0.65rem", color: "var(--accent-primary)" }}>✓</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ────────── component ────────── */
const Listings: React.FC = () => {
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<string>("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const [filters, setFilters] = useState<FilterState>({
    BHK: null,
    Bedroom: "",
    Sharing: "",
    Gender: "",
    Address: "",
    Rent: { min: null, max: null },
    Deposit: { min: null, max: null },
    Restrictions: "",
    Furnished: "",
    Brokerage: { min: null, max: null },
    AvailableDate: "",
    created_at: "",
    author: "",
    Contact: "",
  });

  useEffect(() => {
    fetchListings()
      .then((data: Listing[]) => {
        setListings(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  /* ── ranges  ── */
  const rentRange = { min: 0, max: 60000 };
  const depositRange = { min: 0, max: 200000 };

  /* ── active filter count ── */
  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (filters.BHK !== null) c++;
    if (filters.Bedroom) c++;
    if (filters.Sharing) c++;
    if (filters.Gender) c++;
    if (filters.Address) c++;
    if (filters.Rent.min !== null || filters.Rent.max !== null) c++;
    if (filters.Deposit.min !== null || filters.Deposit.max !== null) c++;
    if (filters.Restrictions) c++;
    if (filters.Furnished) c++;
    if (filters.Brokerage.min !== null || filters.Brokerage.max !== null) c++;
    if (filters.AvailableDate) c++;
    if (filters.author) c++;
    return c;
  }, [filters]);

  /* ── filtering ── */
  const filteredListings = useMemo(() => {
    return listings.filter((msg) => {
      return (
        (filters.BHK === null || msg.bhk === filters.BHK) &&
        (filters.Bedroom === "" || (msg.bedroom || "").toLowerCase() === filters.Bedroom.toLowerCase()) &&
        (filters.Sharing === "" ||
          (filters.Sharing === "true" && msg.sharing) ||
          (filters.Sharing === "false" && !msg.sharing)) &&
        (filters.Gender === "" ||
          (msg.gender != null && msg.gender.toLowerCase() === filters.Gender.toLowerCase())) &&
        (filters.Address === "" ||
          (msg.address || "")
            .toLowerCase()
            .includes(filters.Address.toLowerCase())) &&
        (filters.Rent.min === null ||
          (msg.rent != null && msg.rent >= filters.Rent.min)) &&
        (filters.Rent.max === null ||
          (msg.rent != null && msg.rent <= filters.Rent.max)) &&
        (filters.Deposit.min === null ||
          (msg.deposit != null && msg.deposit >= filters.Deposit.min)) &&
        (filters.Deposit.max === null ||
          (msg.deposit != null && msg.deposit <= filters.Deposit.max)) &&
        (filters.Restrictions === "" ||
          (Array.isArray(msg.restrictions) &&
            msg.restrictions.some((r: string) => norm(r) === norm(filters.Restrictions)))) &&
        (filters.Furnished === "" ||
          norm(msg.furnished || "") === norm(filters.Furnished)) &&
        (filters.Brokerage.min === null ||
          (msg.brokerage != null && msg.brokerage >= filters.Brokerage.min)) &&
        (filters.Brokerage.max === null ||
          (msg.brokerage != null && msg.brokerage <= filters.Brokerage.max)) &&
        (filters.AvailableDate === "" ||
          (msg.available_date || "")
            .toLowerCase()
            .includes(filters.AvailableDate.toLowerCase())) &&
        (filters.author === "" ||
          (msg.author || "").toLowerCase().includes(filters.author.toLowerCase()))
      );
    });
  }, [listings, filters]);

  /* ── sorting ── */
  const sortedListings = useMemo(() => {
    const sorted = [...filteredListings];
    sorted.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortField) {
        case "rent":
          return ((a.rent ?? 0) - (b.rent ?? 0)) * dir;
        case "deposit":
          return ((a.deposit ?? 0) - (b.deposit ?? 0)) * dir;
        case "bhk":
          return ((a.bhk || "").localeCompare(b.bhk || "")) * dir;
        case "brokerage":
          return ((a.brokerage ?? 0) - (b.brokerage ?? 0)) * dir;
        case "created_at":
          return (
            (new Date(a.created_at || "").getTime() -
              new Date(b.created_at || "").getTime()) *
            dir
          );
        case "address":
          return (a.address || "").localeCompare(b.address || "") * dir;
        default:
          return 0;
      }
    });
    return sorted;
  }, [filteredListings, sortField, sortDir]);

  /* ── pagination ── */
  const totalPages = Math.ceil(sortedListings.length / ITEMS_PER_PAGE);
  const paginatedListings = useMemo(
    () =>
      sortedListings.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      ),
    [sortedListings, currentPage]
  );

  const handleSort = useCallback((field: string) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        return prev;
      }
      setSortDir("desc");
      return field;
    });
  }, []);

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field)
      return (
        <ChevronDown
          size={12}
          style={{ color: "var(--text-muted)", marginLeft: 4 }}
        />
      );
    return sortDir === "asc" ? (
      <ChevronUp
        size={12}
        style={{ color: "var(--accent-primary)", marginLeft: 4 }}
      />
    ) : (
      <ChevronDown
        size={12}
        style={{ color: "var(--accent-primary)", marginLeft: 4 }}
      />
    );
  };

  const resetFilters = useCallback(() => {
    setFilters({
      BHK: null,
      Bedroom: "",
      Sharing: "",
      Gender: "",
      Address: "",
      Rent: { min: null, max: null },
      Deposit: { min: null, max: null },
      Restrictions: "",
      Furnished: "",
      Brokerage: { min: null, max: null },
      AvailableDate: "",
      created_at: "",
      author: "",
      Contact: "",
    });
    setCurrentPage(1);
  }, []);

  const getRestrictionIcon = (r: string) => {
    switch (norm(r)) {
      case "NO_NONVEG":
        return <Drumstick size={18} style={{ color: "var(--danger)" }} />;
      case "NO_DRINKING":
        return <Beer size={18} style={{ color: "var(--danger)" }} />;
      case "NO_SMOKING":
        return <Cigarette size={18} style={{ color: "var(--danger)" }} />;
      case "NO_BOYS":
        return <UserX size={18} style={{ color: "var(--danger)" }} />;
      case "NO_COUPLE":
        return <HeartOff size={18} style={{ color: "var(--danger)" }} />;
      case "NO_MUSLIMS":
        return <Ban size={18} style={{ color: "var(--danger)" }} />;
      case "NONE":
        return <ShieldCheck size={18} style={{ color: "var(--success)" }} />;
      default:
        return <AlertCircle size={18} style={{ color: "var(--text-muted)" }} />;
    }
  };

  return (
    <>
      <TopBar
        title="Listings"
        subtitle={`${filteredListings.length} properties found`}
        breadcrumbs={[
          { label: "FlatTracker", href: "/" },
          { label: "Listings" },
        ]}
      />
      <div className="page-enter" style={{ padding: "1rem 1.5rem 1.5rem" }}>
        {/* ── Inline Filter Bar ── */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-primary)",
            borderRadius: "var(--radius-lg)",
            padding: "0.65rem 0.9rem",
            marginBottom: "0.75rem",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          {/* Row 1: Search + Dropdowns + Actions */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            {/* Search */}
            <div style={{ position: "relative", flex: "1 1 180px", maxWidth: 240 }}>
              <input
                className="filter-input"
                type="text"
                placeholder="Search address..."
                value={filters.Address}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFilters((f: FilterState) => ({ ...f, Address: e.target.value }))
                }
                style={{ paddingLeft: "0.75rem", fontSize: "0.75rem", height: 32 }}
              />
            </div>

            {/* Compact custom dropdown filters */}
            <FilterDropdown
              label="BHK"
              value={filters.BHK !== null ? filters.BHK : ""}
              options={[
                { value: "", label: "All BHK" },
                { value: "1", label: "1 BHK" },
                { value: "2", label: "2 BHK" },
                { value: "3", label: "3 BHK" },
                { value: "4", label: "4 BHK" },
              ]}
              onChange={(v) =>
                setFilters((f: FilterState) => ({
                  ...f,
                  BHK: v === "" ? null : v,
                }))
              }
            />

            <FilterDropdown
              label="Furnished"
              value={filters.Furnished}
              options={[
                { value: "", label: "All" },
                { value: "FURNISHED", label: "Furnished" },
                { value: "SEMI_FURNISHED", label: "Semi-Furnished" },
                { value: "UNFURNISHED", label: "Unfurnished" },
              ]}
              onChange={(v) =>
                setFilters((f: FilterState) => ({ ...f, Furnished: v }))
              }
            />

            <FilterDropdown
              label="Sharing"
              value={filters.Sharing}
              options={[
                { value: "", label: "All" },
                { value: "true", label: "Yes" },
                { value: "false", label: "No" },
              ]}
              onChange={(v) =>
                setFilters((f: FilterState) => ({ ...f, Sharing: v }))
              }
            />

            <FilterDropdown
              label="Gender"
              value={filters.Gender}
              options={[
                { value: "", label: "All" },
                { value: "Male", label: "Male" },
                { value: "Female", label: "Female" },
                { value: "Family", label: "Family" },
              ]}
              onChange={(v) =>
                setFilters((f: FilterState) => ({ ...f, Gender: v }))
              }
            />

            <FilterDropdown
              label="Occupancy"
              value={filters.Bedroom}
              options={[
                { value: "", label: "All" },
                { value: "Hall", label: "Hall" },
                { value: "Non-master Bedroom", label: "Non-Master" },
                { value: "Master Bedroom", label: "Master" },
                { value: "Single", label: "Single" },
                { value: "Double", label: "Double" },
              ]}
              onChange={(v) =>
                setFilters((f: FilterState) => ({ ...f, Bedroom: v }))
              }
            />

            <FilterDropdown
              label="Restrictions"
              value={filters.Restrictions}
              options={[
                { value: "", label: "All" },
                { value: "NONE", label: "None" },
                { value: "NO_SMOKING", label: "No Smoking" },
                { value: "NO_DRINKING", label: "No Drinking" },
                { value: "NO_BOYS", label: "No Boys" },
                { value: "NO_NONVEG", label: "No Non-Veg" },
                { value: "NO_COUPLE", label: "No Couple" },
              ]}
              onChange={(v) =>
                setFilters((f: FilterState) => ({ ...f, Restrictions: v }))
              }
            />

            {/* Spacer */}
            <div style={{ flex: 1 }} />

            {/* Range toggle */}
            <button
              className={`btn ${showFilters ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setShowFilters(!showFilters)}
              style={{ height: 32, fontSize: "0.72rem", padding: "0 0.65rem", gap: "0.3rem" }}
            >
              <Filter size={12} />
              Range
              {(filters.Rent.min !== null || filters.Rent.max !== null ||
                filters.Deposit.min !== null || filters.Deposit.max !== null) && (
                <span
                  style={{
                    background: showFilters ? "white" : "var(--accent-primary)",
                    color: showFilters ? "var(--accent-primary)" : "white",
                    borderRadius: "50%",
                    width: 14,
                    height: 14,
                    fontSize: "0.55rem",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  ✓
                </span>
              )}
            </button>

            {/* Clear all */}
            {activeFilterCount > 0 && (
              <button
                className="btn btn-ghost"
                onClick={resetFilters}
                style={{ height: 32, fontSize: "0.72rem", padding: "0 0.65rem", gap: "0.3rem", color: "var(--danger)" }}
              >
                <RotateCcw size={11} />
                Clear ({activeFilterCount})
              </button>
            )}

            {/* Page info */}
            <span
              style={{
                fontSize: "0.68rem",
                color: "var(--text-tertiary)",
                whiteSpace: "nowrap",
                fontWeight: 500,
              }}
            >
              {filteredListings.length} results · Page {currentPage}/{totalPages || 1}
            </span>
          </div>

          {/* Row 2: Range sliders (collapsible) */}
          {showFilters && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "1rem",
                marginTop: "0.65rem",
                paddingTop: "0.65rem",
                borderTop: "1px solid var(--border-primary)",
              }}
            >
              {/* Rent Range */}
              <div>
                <label
                  style={{
                    fontSize: "0.65rem",
                    color: "var(--text-secondary)",
                    fontWeight: 600,
                    display: "block",
                    marginBottom: "0.3rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  Rent Range
                </label>
                <Slider
                  range
                  min={rentRange.min}
                  max={rentRange.max}
                  step={1000}
                  value={[
                    filters.Rent.min ?? rentRange.min,
                    filters.Rent.max ?? rentRange.max,
                  ]}
                  onChange={(v: number | number[]) => {
                    const val = v as number[];
                    setFilters((f: FilterState) => ({
                      ...f,
                      Rent: { min: val[0], max: val[1] },
                    }));
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.65rem",
                    color: "var(--text-tertiary)",
                    marginTop: "0.2rem",
                  }}
                >
                  <span>₹{(filters.Rent.min ?? rentRange.min).toLocaleString()}</span>
                  <span>₹{(filters.Rent.max ?? rentRange.max).toLocaleString()}</span>
                </div>
              </div>

              {/* Deposit Range */}
              <div>
                <label
                  style={{
                    fontSize: "0.65rem",
                    color: "var(--text-secondary)",
                    fontWeight: 600,
                    display: "block",
                    marginBottom: "0.3rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  Deposit Range
                </label>
                <Slider
                  range
                  min={depositRange.min}
                  max={depositRange.max}
                  step={5000}
                  value={[
                    filters.Deposit.min ?? depositRange.min,
                    filters.Deposit.max ?? depositRange.max,
                  ]}
                  onChange={(v: number | number[]) => {
                    const val = v as number[];
                    setFilters((f: FilterState) => ({
                      ...f,
                      Deposit: { min: val[0], max: val[1] },
                    }));
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.65rem",
                    color: "var(--text-tertiary)",
                    marginTop: "0.2rem",
                  }}
                >
                  <span>
                    ₹{(filters.Deposit.min ?? depositRange.min).toLocaleString()}
                  </span>
                  <span>
                    ₹{(filters.Deposit.max ?? depositRange.max).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Table ── */}
        <div
          className="glass-card"
          style={{ overflow: "hidden" }}
        >
          {loading ? (
            <div style={{ padding: "2rem" }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="skeleton"
                  style={{ height: 48, marginBottom: 8 }}
                />
              ))}
            </div>
          ) : (
            <div style={{ overflowX: "auto", transform: "translateZ(0)" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th
                      style={{ cursor: "pointer" }}
                      onClick={() => handleSort("address")}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        Address
                        <SortIcon field="address" />
                      </div>
                    </th>
                    <th
                      style={{ cursor: "pointer" }}
                      onClick={() => handleSort("bhk")}
                    >
                      <div
                        style={{ display: "flex", alignItems: "center" }}
                      >
                        BHK
                        <SortIcon field="bhk" />
                      </div>
                    </th>
                    <th>Occupancy</th>
                    <th>Sharing</th>
                    <th>Gender</th>
                    <th
                      style={{ cursor: "pointer" }}
                      onClick={() => handleSort("rent")}
                    >
                      <div
                        style={{ display: "flex", alignItems: "center" }}
                      >
                        Rent
                        <SortIcon field="rent" />
                      </div>
                    </th>
                    <th
                      style={{ cursor: "pointer" }}
                      onClick={() => handleSort("deposit")}
                    >
                      <div
                        style={{ display: "flex", alignItems: "center" }}
                      >
                        Deposit
                        <SortIcon field="deposit" />
                      </div>
                    </th>
                    <th>Restrictions</th>
                    <th>Furnished</th>
                    <th
                      style={{ cursor: "pointer" }}
                      onClick={() => handleSort("brokerage")}
                    >
                      <div
                        style={{ display: "flex", alignItems: "center" }}
                      >
                        Brokerage
                        <SortIcon field="brokerage" />
                      </div>
                    </th>
                    <th>Available</th>
                    <th
                      style={{ cursor: "pointer" }}
                      onClick={() => handleSort("created_at")}
                    >
                      <div
                        style={{ display: "flex", alignItems: "center" }}
                      >
                        Posted
                        <SortIcon field="created_at" />
                      </div>
                    </th>
                    <th>Contact</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedListings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={14}
                        style={{
                          textAlign: "center",
                          padding: "3rem",
                          color: "var(--text-muted)",
                        }}
                      >
                        No listings found matching your filters
                      </td>
                    </tr>
                  ) : (
                    paginatedListings.map((msg) => (
                      <tr
                        key={msg.id}
                        style={{ cursor: "pointer" }}
                        onClick={() => navigate(`/listings/${msg.id}`)}
                      >
                        <td
                          style={{
                            maxWidth: 180,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            fontWeight: 500,
                          }}
                        >
                          {msg.address || "—"}
                        </td>
                        <td>
                          <span className="badge badge-info">
                            {msg.bhk ? `${msg.bhk} BHK` : "—"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              (msg.bedroom || "").toLowerCase().includes("master")
                                ? "badge-info"
                                : (msg.bedroom || "").toLowerCase() === "hall"
                                ? "badge-success"
                                : "badge-neutral"
                            }`}
                          >
                            {msg.bedroom
                              ? titleCase(msg.bedroom.replace(/bedroom/i, "").trim() || msg.bedroom)
                              : "—"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              msg.sharing
                                ? "badge-success"
                                : "badge-neutral"
                            }`}
                          >
                            {msg.sharing ? "Yes" : "No"}
                          </span>
                        </td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: "0.25rem",
                              flexWrap: "wrap",
                            }}
                          >
                            {msg.gender ? (
                              <span
                                className={`badge ${
                                  msg.gender.toLowerCase() === "male"
                                    ? "badge-info"
                                    : msg.gender.toLowerCase() === "female"
                                    ? "badge-purple"
                                    : "badge-success"
                                }`}
                              >
                                {titleCase(msg.gender)}
                              </span>
                            ) : (
                              "—"
                            )}
                          </div>
                        </td>
                        <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                          {formatCurrency(msg.rent)}
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {formatCurrency(msg.deposit)}
                        </td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: "0.35rem",
                              alignItems: "center",
                            }}
                          >
                            {Array.isArray(msg.restrictions) && msg.restrictions.length > 0
                              ? msg.restrictions.map((r: string, i: number) => (
                                  <span
                                    key={i}
                                    title={titleCase(r.replace(/_/g, " "))}
                                    className="tooltip-wrapper"
                                  >
                                    {getRestrictionIcon(r)}
                                  </span>
                                ))
                              : "—"}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              norm(msg.furnished || "") === "FURNISHED"
                                ? "badge-success"
                                : norm(msg.furnished || "") === "UNFURNISHED"
                                ? "badge-danger"
                                : "badge-warning"
                            }`}
                          >
                            {msg.furnished ? titleCase(msg.furnished.replace(/_/g, " ")) :
                              "N/A"}
                          </span>
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {msg.brokerage
                            ? formatCurrency(msg.brokerage)
                            : "—"}
                        </td>
                        <td
                          style={{
                            whiteSpace: "nowrap",
                            fontSize: "0.8rem",
                          }}
                        >
                          {msg.available_date || "—"}
                        </td>
                        <td
                          style={{
                            whiteSpace: "nowrap",
                            color: "var(--text-tertiary)",
                            fontSize: "0.8rem",
                          }}
                        >
                          {msg.created_at
                            ? formatDistanceToNow(parseISO(msg.created_at), {
                                addSuffix: true,
                              })
                            : "—"}
                        </td>
                        <td
                          style={{
                            fontSize: "0.8rem",
                            maxWidth: 120,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {msg.contact_detail || "—"}
                        </td>
                        <td>
                          <button
                            className="btn-icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/listings/${msg.id}`);
                            }}
                            title="View details"
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "0.5rem",
              marginTop: "1.25rem",
            }}
          >
            <button
              className="btn btn-ghost"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              style={{ opacity: currentPage === 1 ? 0.4 : 1 }}
            >
              <ChevronLeft size={14} />
              Previous
            </button>

            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              let page: number;
              if (totalPages <= 7) {
                page = i + 1;
              } else if (currentPage <= 4) {
                page = i + 1;
              } else if (currentPage >= totalPages - 3) {
                page = totalPages - 6 + i;
              } else {
                page = currentPage - 3 + i;
              }
              return (
                <button
                  key={page}
                  className={`btn ${currentPage === page ? "btn-primary" : "btn-ghost"}`}
                  style={{ minWidth: 36, padding: "0.55rem 0.5rem" }}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              );
            })}

            <button
              className="btn btn-ghost"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              style={{ opacity: currentPage === totalPages ? 0.4 : 1 }}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default Listings;
