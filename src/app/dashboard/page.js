
"use client";

import { useEffect, useState } from "react";

export default function DashboardPage() {
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [wishlist, setWishlist] = useState([]);
const [wishlistLoading, setWishlistLoading] = useState(true);
const [wishlistError, setWishlistError] = useState("");
  const [summary, setSummary] = useState({
    total: 0,
    upcoming: 0,
    past: 0,
  });

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


useEffect(() => {
  async function loadDashboard() {
    try {
      const [profileResponse, bookingResponse, wishlistResponse] =
        await Promise.all([
          fetch("/api/profile", {
            credentials: "include",
            cache: "no-store",
          }),
          fetch("/api/bookings", {
            credentials: "include",
            cache: "no-store",
          }),
          fetch("/api/wishlist", {
            credentials: "include",
            cache: "no-store",
          }),
        ]);

      const profileResult = await profileResponse.json();
      const bookingResult = await bookingResponse.json();
      const wishlistResult = await wishlistResponse.json();

      if (!profileResponse.ok || !profileResult.success) {
        throw new Error("Could not load customer profile");
      }

      if (!bookingResponse.ok || !bookingResult.success) {
        throw new Error("Could not load booking history");
      }

      if (!wishlistResponse.ok || !wishlistResult.success) {
        throw new Error("Could not load wishlist");
      }

      const customer = profileResult.data.profile;

      setProfile(customer);
      setFullName(customer.full_name || "");
      setPhone(customer.phone || "");

      setBookings(bookingResult.data.bookings || []);
      setWishlist(wishlistResult.data.wishlist || []);

      setSummary(
        bookingResult.data.summary || {
          total: 0,
          upcoming: 0,
          past: 0,
        }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setWishlistLoading(false);
    }
  }

  loadDashboard();
}, []);


  
async function handleProfileUpdate(e) {
  e.preventDefault();
  setSaving(true);
  setMessage("");

  try {
    const response = await fetch("/api/profile", {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        full_name: fullName,
        phone: phone,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Profile update failed");
    }

    setProfile(result.data.profile);
    setEditing(false);
    setMessage("Profile updated successfully!");
  } catch (err) {
    setMessage(err.message);
  } finally {
    setSaving(false);
  }
}

async function handleRemoveWishlist(hotelId) {
  try {
    const response = await fetch("/api/wishlist", {
      method: "DELETE",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        hotel_id: hotelId,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Could not remove hotel");
    }

    setWishlist((currentWishlist) =>
      currentWishlist.filter(
        (item) => item.hotel_id !== hotelId
      )
    );

    setMessage("Hotel removed from wishlist successfully!");
    setWishlistError("");
  } catch (err) {
    setWishlistError(err.message);
  }
}

  if (loading) {
    return <main style={{ padding: 30 }}>Loading dashboard...</main>;
  }

  if (error) {
    return (
      <main style={{ padding: 30 }}>
        <h2>Dashboard Error</h2>
        <p>{error}</p>
        <a href="/login">Go to login</a>
      </main>
    );
  }

  return (
    <main style={{
      maxWidth: 1100,
      margin: "30px auto",
      padding: 24,
      color: "#222",
    }}>
      <h1>Welcome, {profile.full_name || "Customer"}!</h1>
      <p>Your Hotel Booking Dashboard</p>

      <section style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 16,
        marginTop: 30,
      }}>
        <SummaryCard title="Total Bookings" value={summary.total} />
        <SummaryCard title="Upcoming Bookings" value={summary.upcoming} />
        <SummaryCard title="Past Bookings" value={summary.past} />
      </section>

      <section style={cardStyle}>
        <h2>My Profile</h2>

        {message && <p>{message}</p>}

        {!editing ? (
          <>
            <p><strong>Name:</strong> {profile.full_name || "Not added"}</p>
            <p><strong>Email:</strong> {profile.email}</p>
            <p><strong>Phone:</strong> {profile.phone || "Not added"}</p>
            <p><strong>Account:</strong> {profile.role}</p>

            <button
              onClick={() => {
                setFullName(profile.full_name || "");
                setPhone(profile.phone || "");
                setEditing(true);
                setMessage("");
              }}
              style={buttonStyle}
            >
              Edit Profile
            </button>
          </>
        ) : (
          <form onSubmit={handleProfileUpdate}>
            <label>Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={2}
              maxLength={100}
              style={inputStyle}
            />

            <label>Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={20}
              style={inputStyle}
            />

            <button type="submit" disabled={saving} style={buttonStyle}>
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setFullName(profile.full_name || "");
                setPhone(profile.phone || "");
              }}
              style={{ ...buttonStyle, background: "#64748b" }}
            >
              Cancel
            </button>
          </form>
        )}
      </section>

      <section style={cardStyle}>
        <h2>My Booking History</h2>

        {bookings.length === 0 ? (
         <p>You haven&apos;t made any bookings yet.</p>
        ) : (
          bookings.map((booking) => (
            <article key={booking.id} style={bookingStyle}>
              <h3>Booking Reference: {booking.reference}</h3>
              <p><strong>Room:</strong> {booking.room_name || "Room details unavailable"}</p>
              <p><strong>Check-in:</strong> {booking.check_in}</p>
              <p><strong>Check-out:</strong> {booking.check_out}</p>
              <p><strong>Adults:</strong> {booking.adults}</p>
              <p><strong>Rooms:</strong> {booking.rooms_count}</p>
              <p><strong>Amount:</strong> {booking.currency} {booking.amount}</p>
              <p><strong>Booking Status:</strong> {booking.status}</p>
              <p><strong>Payment Status:</strong> {booking.payment_status}</p>
             {String(booking.status).trim().toLowerCase() === "confirmed" && (
  <a
    href={`/hotel-reviews?hotel_id=${booking.hotel_id}&booking_id=${booking.id}`}
    style={{
      display: "inline-block",
      marginTop: 10,
      padding: "10px 16px",
      background: "#2563eb",
      color: "#fff",
      borderRadius: 6,
      textDecoration: "none",
    }}
  >
    Write Review
  </a>
)}
            </article>
          ))
        )}
      </section>

      <section style={cardStyle}>
  <h2>My Wishlist ❤️</h2>

  {wishlistLoading ? (
    <p>Loading your saved hotels...</p>
  ) : wishlistError ? (
    <p style={{ color: "red" }}>{wishlistError}</p>
  ) : wishlist.length === 0 ? (
   <p>You haven&apos;t saved any hotels yet.</p>
  ) : (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
      gap: 18,
    }}>
      {wishlist.map((item) => {
        const hotel = item.hotels;

        return (
          <article key={item.id} style={bookingStyle}>
            {hotel?.main_image || hotel?.image_url ? (
              <img
                src={hotel.main_image || hotel.image_url}
                alt={hotel.name}
                style={{
                  width: "100%",
                  height: 160,
                  objectFit: "cover",
                  borderRadius: 8,
                }}
              />
            ) : null}

            <h3>{hotel?.name || "Hotel"}</h3>

            <p>
              <strong>Location:</strong>{" "}
              {hotel?.city || "Unknown"}
              {hotel?.country ? `, ${hotel.country.trim()}` : ""}
            </p>

            <p>
              <strong>Rating:</strong>{" "}
              {hotel?.rating ?? "Not rated"} / 5
            </p>

            <p>
              <strong>Price:</strong>{" "}
              {hotel?.price_per_night != null
                ? `₹${Number(hotel.price_per_night).toLocaleString("en-IN")} / night`
                : "Price unavailable"}
            </p>

            <button
              onClick={() => handleRemoveWishlist(item.hotel_id)}
              style={{
                ...buttonStyle,
                background: "#dc2626",
              }}
            >
              Remove from Wishlist
            </button>
          </article>
        );
      })}
    </div>
  )}
</section>
    </main>
  );
}

function SummaryCard({ title, value }) {
  return (
    <div style={{
      background: "#f1f5f9",
      padding: 22,
      borderRadius: 10,
    }}>
      <h3>{title}</h3>
      <h2>{value}</h2>
    </div>
  );
}

const cardStyle = {
  marginTop: 25,
  padding: 22,
  border: "1px solid #ddd",
  borderRadius: 10,
};

const inputStyle = {
  display: "block",
  width: "100%",
  padding: 12,
  margin: "8px 0 18px",
  border: "1px solid #ccc",
  borderRadius: 6,
  background: "#fff",
  color: "#222",
};

const buttonStyle = {
  padding: "11px 20px",
  marginRight: 10,
  marginTop: 10,
  background: "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
};

const bookingStyle = {
  border: "1px solid #ddd",
  borderRadius: 8,
  padding: 16,
  marginTop: 15,
};

