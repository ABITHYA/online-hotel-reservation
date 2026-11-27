"use client";

import { useEffect, useState } from "react";

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusUpdates, setStatusUpdates] = useState({});
const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    async function loadBookings() {
      try {
        const response = await fetch("/api/admin/bookings");
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to load bookings"
          );
        }

        setBookings(result.data?.bookings || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBookings();
  }, []);
  async function saveBookingStatus(bookingId) {
  const newStatus = statusUpdates[bookingId];

  if (!newStatus) {
    alert("Please select a booking status.");
    return;
  }

  try {
    setSavingId(bookingId);

    const response = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: bookingId,
        status: newStatus,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error?.message || "Could not update booking status"
      );
    }

    setBookings((currentBookings) =>
      currentBookings.map((booking) =>
        booking.id === bookingId
          ? { ...booking, status: newStatus }
          : booking
      )
    );

    alert("Booking status updated successfully!");
  } catch (err) {
    alert(err.message);
  } finally {
    setSavingId(null);
  }
}

  function getRelation(value) {
    if (Array.isArray(value)) {
      return value[0] || {};
    }

    return value || {};
  }

  if (loading) {
    return <p className="p-6">Loading bookings...</p>;
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <main className="p-6">
      <h1 className="mb-2 text-2xl font-bold">
        Booking Management
      </h1>

      <p className="mb-6 text-gray-600">
        View and manage all hotel bookings.
      </p>

      <div className="mb-4 rounded-lg border p-4">
        <p className="text-sm text-gray-500">
          Total Bookings
        </p>
        <p className="text-2xl font-bold">
          {bookings.length}
        </p>
      </div>

      {bookings.length === 0 ? (
        <p>No bookings found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Hotel</th>
                <th className="p-3">Check-in</th>
                <th className="p-3">Check-out</th>
                <th className="p-3">Status</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Amount</th>
              </tr>
            </thead>

            <tbody>
              {bookings.map((booking) => {
                const profile = getRelation(
                  booking.profiles
                );

                const hotel = getRelation(
                  booking.hotels
                );

                const customerName =
                  `${booking.holder_first_name || ""} ${
                    booking.holder_last_name || ""
                  }`.trim() ||
                  profile.full_name ||
                  "Customer";

                const customerEmail =
                  booking.holder_email ||
                  profile.email ||
                  "—";

                const hotelName =
                  hotel.name || "Hotel";

                const hotelLocation = [
                  hotel.city,
                  hotel.country,
                ]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <tr
                    key={booking.id}
                    className="border-t"
                  >
                    <td className="p-3 font-medium">
                      {booking.reference || "—"}
                    </td>

                    <td className="p-3">
                      <div>{customerName}</div>
                      <div className="text-gray-500">
                        {customerEmail}
                      </div>
                    </td>

                    <td className="p-3">
                      <div>{hotelName}</div>
                      <div className="text-gray-500">
                        {hotelLocation}
                      </div>
                    </td>

                    <td className="p-3">
                      {booking.check_in || "—"}
                    </td>

                    <td className="p-3">
                      {booking.check_out || "—"}
                    </td>

                    <td className="p-3">
  <div className="flex flex-col gap-2">
    <select
      className="rounded border p-2"
      value={
        statusUpdates[booking.id] ??
        booking.status ??
        "pending_payment"
      }
      onChange={(event) =>
        setStatusUpdates((current) => ({
          ...current,
          [booking.id]: event.target.value,
        }))
      }
    >
      <option value="pending_payment">Pending Payment</option>
      <option value="payment_verified">Payment Verified</option>
      <option value="confirming">Confirming</option>
      <option value="confirmed">Confirmed</option>
      <option value="failed">Failed</option>
      <option value="needs_review">Needs Review</option>
      <option value="cancelled">Cancelled</option>
    </select>

    <button
      className="rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-50"
      disabled={savingId === booking.id}
      onClick={() => saveBookingStatus(booking.id)}
    >
      {savingId === booking.id
        ? "Saving..."
        : "Save Status"}
    </button>
  </div>
</td>

                    <td className="p-3">
                      {booking.payment_status || "—"}
                    </td>

                    <td className="p-3">
                      {booking.amount != null
                        ? `${booking.currency || ""} ${booking.amount}`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}