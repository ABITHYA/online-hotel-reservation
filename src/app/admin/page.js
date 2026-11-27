
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function AdminDashboardPage() {
  const [statistics, setStatistics] = useState({
    users: 0,
    bookings: 0,
    hotels: 0,
    reviews: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch("/api/admin/dashboard", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error?.message || "Could not load dashboard"
          );
        }

        setStatistics(result.data.statistics);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const cards = [
    {
      title: "Total Users",
      value: statistics.users,
      description: "Registered customers",
    },
    {
      title: "Total Bookings",
      value: statistics.bookings,
      description: "All hotel bookings",
    },
    {
      title: "Total Hotels",
      value: statistics.hotels,
      description: "Hotels in the database",
    },
    {
      title: "Total Reviews",
      value: statistics.reviews,
      description: "Customer reviews",
    },
  ];

  return (
    <main style={styles.container}>
      <header style={styles.header}>
        <div>
          <p style={styles.label}>ADMIN PANEL</p>
          <h1 style={styles.heading}>Dashboard Overview</h1>
          <p style={styles.subtitle}>
            Manage your hotel booking portal.
          </p>
        </div>
      </header>

      {error && <p style={styles.error}>{error}</p>}

      {loading ? (
        <p>Loading dashboard statistics...</p>
      ) : (
        <section style={styles.grid}>
          {cards.map((card) => (
            <article key={card.title} style={styles.card}>
              <p style={styles.cardTitle}>{card.title}</p>
              <h2 style={styles.number}>{card.value}</h2>
              <p style={styles.cardDescription}>
                {card.description}
              </p>
            </article>
          ))}
        </section>
      )}

      <section style={styles.management}>
        <h2 style={styles.sectionTitle}>Management</h2>

        <Link href="/admin/reviews" style={styles.linkCard}>
          <div>
            <h3 style={styles.linkTitle}>Review Moderation</h3>
            <p style={styles.linkDescription}>
              View, publish, or hide customer reviews.
            </p>
          </div>

          <span style={styles.arrow}>→</span>
        </Link>
                <Link href="/admin/bookings" style={styles.linkCard}>
          <div>
            <h3 style={styles.linkTitle}>Booking Management</h3>
            <p style={styles.linkDescription}>
              View all hotel bookings and payment statuses.
            </p>
          </div>

          <span style={styles.arrow}>→</span>
               </Link>

        <Link href="/admin/users" style={styles.linkCard}>
          <div>
            <h3 style={styles.linkTitle}>User Management</h3>
            <p style={styles.linkDescription}>
              View registered customers and their account details.
            </p>
          </div>

          <span style={styles.arrow}>→</span>
        </Link>
      </section>
    </main>
  );
}

const styles = {
  container: {
    maxWidth: "1100px",
    margin: "40px auto",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    marginBottom: "32px",
  },
  label: {
    color: "#64748b",
    fontSize: "13px",
    fontWeight: "bold",
    letterSpacing: "2px",
  },
  heading: {
    fontSize: "32px",
    margin: "8px 0",
  },
  subtitle: {
    color: "#64748b",
    margin: 0,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "20px",
  },
  card: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "14px",
    padding: "24px",
    boxShadow: "0 3px 12px rgba(0,0,0,0.04)",
  },
  cardTitle: {
    color: "#64748b",
    margin: 0,
    fontSize: "15px",
  },
  number: {
    fontSize: "36px",
    margin: "14px 0",
    color: "#0f172a",
  },
  cardDescription: {
    color: "#94a3b8",
    margin: 0,
    fontSize: "13px",
  },
  management: {
    marginTop: "40px",
  },
  sectionTitle: {
    fontSize: "22px",
    marginBottom: "18px",
  },
  linkCard: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    padding: "22px",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    background: "white",
    color: "inherit",
    textDecoration: "none",
  },
  linkTitle: {
    margin: 0,
    fontSize: "18px",
  },
  linkDescription: {
    margin: "8px 0 0",
    color: "#64748b",
  },
  arrow: {
    fontSize: "26px",
    color: "#64748b",
  },
  error: {
    padding: "12px",
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "8px",
  },
};
