import TopBar from "@/components/layout/TopBar";
import { fetchListings } from "@/services/api";
import { Listing } from "@/types";
import { formatDistanceToNow, parseISO } from "date-fns";
import {
  ArrowLeft,
  Ban,
  Beer,
  Building2,
  Calendar,
  Cigarette,
  Contact,
  HeartOff,
  Home,
  IndianRupee,
  MapPin,
  Share2,
  ShieldCheck,
  UserX,
  Users,
  Utensils,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const formatCurrency = (n: number | null | undefined) => {
  const num = Number(n);
  return num > 0 ? `₹${num.toLocaleString("en-IN")}` : "—";
};

/* normalize "no nonveg" → "NO_NONVEG" */
const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "_");

/* title-case helper */
const titleCase = (s: string) =>
  s.replace(/\b\w/g, (c) => c.toUpperCase());

const getRestrictionLabel = (r: string) => {
  switch (norm(r)) {
    case "NO_NONVEG":
      return { icon: Utensils, label: "No Non-Veg", color: "var(--danger)" };
    case "NO_DRINKING":
      return { icon: Beer, label: "No Drinking", color: "var(--danger)" };
    case "NO_SMOKING":
      return { icon: Cigarette, label: "No Smoking", color: "var(--danger)" };
    case "NO_BOYS":
      return { icon: UserX, label: "No Boys", color: "var(--danger)" };
    case "NO_COUPLE":
      return { icon: HeartOff, label: "No Couple", color: "var(--danger)" };
    case "NO_MUSLIMS":
      return { icon: Ban, label: "No Muslims", color: "var(--danger)" };
    case "NONE":
      return {
        icon: ShieldCheck,
        label: "No Restrictions",
        color: "var(--success)",
      };
    default:
      return { icon: ShieldCheck, label: titleCase(r), color: "var(--text-muted)" };
  }
};

const ListingDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings()
      .then((data: Listing[]) => {
        const found = data.find((m: Listing) => m.id === Number(id));
        setListing(found || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <>
        <TopBar title="Listing Detail" breadcrumbs={[{ label: "FlatTracker", href: "/" }, { label: "Listings", href: "/listings" }, { label: "Detail" }]} />
        <div style={{ padding: "2rem" }}>
          <div className="skeleton" style={{ height: 400 }} />
        </div>
      </>
    );
  }

  if (!listing) {
    return (
      <>
        <TopBar title="Listing Not Found" breadcrumbs={[{ label: "FlatTracker", href: "/" }, { label: "Listings", href: "/listings" }]} />
        <div
          className="page-enter"
          style={{
            padding: "4rem 2rem",
            textAlign: "center",
          }}
        >
          <Building2
            size={48}
            style={{ color: "var(--text-muted)", margin: "0 auto 1rem" }}
          />
          <h2
            style={{
              fontSize: "1.2rem",
              fontWeight: 700,
              color: "var(--text-primary)",
              marginBottom: "0.5rem",
            }}
          >
            Listing not found
          </h2>
          <p
            style={{
              fontSize: "0.85rem",
              color: "var(--text-tertiary)",
              marginBottom: "1.5rem",
            }}
          >
            The listing you're looking for doesn't exist or has been removed.
          </p>
          <button className="btn btn-primary" onClick={() => navigate("/listings")}>
            <ArrowLeft size={14} />
            Back to Listings
          </button>
        </div>
      </>
    );
  }

  const infoItems = [
    { icon: Building2, label: "BHK", value: listing.bhk ? `${listing.bhk} BHK` : "—" },
    { icon: Home, label: "Occupancy", value: listing.bedroom ? titleCase(listing.bedroom) : "—" },
    {
      icon: Share2,
      label: "Sharing",
      value: listing.sharing ? "Yes" : "No",
    },
    {
      icon: Users,
      label: "Gender",
      value: listing.gender ? titleCase(listing.gender) : "—",
    },
    {
      icon: IndianRupee,
      label: "Rent",
      value: formatCurrency(listing.rent),
    },
    {
      icon: IndianRupee,
      label: "Total Rent",
      value: formatCurrency(listing.total_rent),
    },
    {
      icon: IndianRupee,
      label: "Deposit",
      value: formatCurrency(listing.deposit),
    },
    {
      icon: IndianRupee,
      label: "Brokerage",
      value: listing.brokerage ? formatCurrency(listing.brokerage) : "None",
    },
    {
      icon: Home,
      label: "Furnished",
      value: listing.furnished ? titleCase(listing.furnished.replace(/_/g, " ")) : "N/A",
    },
    {
      icon: Calendar,
      label: "Available Date",
      value: listing.available_date || "—",
    },
    {
      icon: Contact,
      label: "Contact",
      value: listing.contact_detail || "—",
    },
  ];

  return (
    <>
      <TopBar
        title={listing.address || `Listing #${listing.id}`}
        subtitle={listing.created_at ? `Posted ${formatDistanceToNow(parseISO(listing.created_at), {
          addSuffix: true,
        })}` : undefined}
        breadcrumbs={[
          { label: "FlatTracker", href: "/" },
          { label: "Listings", href: "/listings" },
          { label: listing.address || `#${listing.id}` },
        ]}
      />
      <div className="page-enter" style={{ padding: "1.5rem 2rem 2rem" }}>
        {/* Back button */}
        <button
          className="btn btn-ghost"
          onClick={() => navigate("/listings")}
          style={{ marginBottom: "1.25rem" }}
        >
          <ArrowLeft size={14} />
          Back to Listings
        </button>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr",
            gap: "1.25rem",
          }}
        >
          {/* Left: Details */}
          <div>
            {/* Info Cards */}
            <div
              className="glass-card"
              style={{ padding: "1.5rem", marginBottom: "1.25rem" }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  marginBottom: "1.5rem",
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "var(--radius-md)",
                    background: "rgba(99, 102, 241, 0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MapPin size={22} style={{ color: "var(--accent-primary)" }} />
                </div>
                <div>
                  <h2
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: 700,
                      color: "var(--text-primary)",
                    }}
                  >
                    {listing.address || "Address not specified"}
                  </h2>
                  <p
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-tertiary)",
                      marginTop: "0.1rem",
                    }}
                  >
                    Posted by {listing.author || "Unknown"} ·{" "}
                    {listing.created_at
                      ? new Date(listing.created_at).toLocaleDateString("en-IN", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "—"}
                  </p>
                </div>
              </div>

              {/* Price highlight */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "1rem",
                  marginBottom: "1.5rem",
                }}
              >
                {[
                  {
                    label: "Monthly Rent",
                    value: formatCurrency(listing.rent),
                    color: "var(--success)",
                  },
                  {
                    label: "Deposit",
                    value: formatCurrency(listing.deposit),
                    color: "var(--warning)",
                  },
                  {
                    label: "Brokerage",
                    value: listing.brokerage
                      ? formatCurrency(listing.brokerage)
                      : "None",
                    color: "var(--info)",
                  },
                ].map((p, i) => (
                  <div
                    key={i}
                    style={{
                      background: "var(--bg-tertiary)",
                      borderRadius: "var(--radius-md)",
                      padding: "1rem",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "1.25rem",
                        fontWeight: 800,
                        color: p.color,
                        letterSpacing: "-0.02em",
                      }}
                    >
                      {p.value}
                    </div>
                    <div
                      style={{
                        fontSize: "0.7rem",
                        color: "var(--text-tertiary)",
                        marginTop: "0.25rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        fontWeight: 600,
                      }}
                    >
                      {p.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Info Grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "0.75rem",
                }}
              >
                {infoItems.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.75rem",
                        background: "var(--bg-tertiary)",
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      <Icon
                        size={16}
                        style={{ color: "var(--text-muted)", flexShrink: 0 }}
                      />
                      <div>
                        <div
                          style={{
                            fontSize: "0.65rem",
                            color: "var(--text-muted)",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            fontWeight: 600,
                          }}
                        >
                          {item.label}
                        </div>
                        <div
                          style={{
                            fontSize: "0.85rem",
                            color: "var(--text-primary)",
                            fontWeight: 500,
                          }}
                        >
                          {item.value}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Restrictions */}
            <div
              className="glass-card"
              style={{ padding: "1.5rem" }}
            >
              <h3
                style={{
                  fontSize: "0.9rem",
                  fontWeight: 700,
                  color: "var(--text-primary)",
                  marginBottom: "1rem",
                }}
              >
                Restrictions
              </h3>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                {Array.isArray(listing.restrictions) &&
                listing.restrictions.length > 0 ? (
                  listing.restrictions.map((r: string, i: number) => {
                    const restriction = getRestrictionLabel(r);
                    const Icon = restriction.icon;
                    return (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.5rem 0.85rem",
                          background: "var(--bg-tertiary)",
                          borderRadius: "var(--radius-sm)",
                          border: "1px solid var(--border-primary)",
                        }}
                      >
                        <Icon size={14} style={{ color: restriction.color }} />
                        <span
                          style={{
                            fontSize: "0.8rem",
                            color: restriction.color,
                            fontWeight: 500,
                          }}
                        >
                          {restriction.label}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <span
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    No restrictions listed
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Raw Text */}
          <div>
            <div
              className="glass-card"
              style={{ padding: "1.5rem", position: "sticky", top: 100 }}
            >
              <h3
                style={{
                  fontSize: "0.9rem",
                  fontWeight: 700,
                  color: "var(--text-primary)",
                  marginBottom: "1rem",
                }}
              >
                Original Message
              </h3>
              <div
                style={{
                  background: "var(--bg-tertiary)",
                  borderRadius: "var(--radius-sm)",
                  padding: "1rem",
                  fontSize: "0.82rem",
                  lineHeight: 1.7,
                  color: "var(--text-secondary)",
                  maxHeight: 500,
                  overflowY: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  border: "1px solid var(--border-primary)",
                }}
              >
                {listing.raw_message}
              </div>
              <div
                style={{
                  marginTop: "1rem",
                  fontSize: "0.7rem",
                  color: "var(--text-muted)",
                }}
              >
                Sent by <strong style={{ color: "var(--text-secondary)" }}>{listing.author || "Unknown"}</strong>{" "}
                on{" "}
                {listing.created_at
                  ? new Date(listing.created_at).toLocaleString("en-IN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ListingDetail;
