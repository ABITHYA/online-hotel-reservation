
"use client";

import { useEffect, useState } from "react";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadUsers() {
      try {
        const response = await fetch("/api/admin/users", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error?.message || "Could not load users"
          );
        }

        setUsers(result.data?.users || []);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    }

    loadUsers();
  }, []);

  return (
    <main style={styles.container}>
      <h1 style={styles.heading}>User Management</h1>

      <p style={styles.subtitle}>
        View registered customers and their account details.
      </p>

      {error && <p style={styles.error}>{error}</p>}

      {loading ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No registered users found.</p>
      ) : (
        <>
          <p style={styles.count}>
            Total registered users: {users.length}
          </p>

          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Phone</th>
                  <th style={styles.th}>Role</th>
                  <th style={styles.th}>Registered</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td style={styles.td}>
                      {user.full_name || "Not provided"}
                    </td>

                    <td style={styles.td}>{user.email}</td>

                    <td style={styles.td}>
                      {user.phone || "Not provided"}
                    </td>

                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.role,
                          background:
                            user.role === "admin"
                              ? "#dbeafe"
                              : "#dcfce7",
                          color:
                            user.role === "admin"
                              ? "#1d4ed8"
                              : "#166534",
                        }}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td style={styles.td}>
                      {user.created_at
                        ? new Date(
                            user.created_at
                          ).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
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
  heading: {
    fontSize: "30px",
    margin: 0,
  },
  subtitle: {
    color: "#64748b",
    marginTop: "10px",
    marginBottom: "28px",
  },
  count: {
    color: "#64748b",
    marginBottom: "16px",
  },
  tableWrapper: {
    width: "100%",
    overflowX: "auto",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    background: "white",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },
  th: {
    padding: "16px",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    color: "#475569",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "16px",
    borderBottom: "1px solid #e2e8f0",
    color: "#334155",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },
  role: {
    display: "inline-block",
    padding: "5px 10px",
    borderRadius: "16px",
    fontSize: "12px",
    fontWeight: "bold",
  },
  error: {
    padding: "12px",
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "8px",
  },
};
