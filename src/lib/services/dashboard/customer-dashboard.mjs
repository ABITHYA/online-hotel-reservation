const EMPTY_SUMMARY = Object.freeze({ total: 0, upcoming: 0, past: 0 });

export function getCustomerDashboardRedirect(user) {
  return user ? null : "/auth/login?next=%2Fdashboard";
}

export function createInitialCustomerDashboardState() {
  return {
    status: "loading",
    profile: null,
    bookings: [],
    wishlists: [],
    summary: { ...EMPTY_SUMMARY },
    error: null,
    wishlistError: null,
  };
}

export function summarizeCustomerBookings(bookings, today = new Date()) {
  const todayString = typeof today === "string" ? today : today.toISOString().slice(0, 10);
  const rows = Array.isArray(bookings) ? bookings : [];
  const confirmed = rows.filter((booking) => booking?.bookingStatus === "confirmed");

  return {
    total: rows.length,
    upcoming: confirmed.filter((booking) =>
      typeof booking.checkIn === "string" && booking.checkIn >= todayString
    ).length,
    past: confirmed.filter((booking) =>
      typeof booking.checkOut === "string" && booking.checkOut < todayString
    ).length,
  };
}

async function requestData(fetcher, path, options = {}) {
  const response = await fetcher(path, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response. Please try again.");
  }

  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "We could not load your dashboard. Please try again.");
  }

  return payload.data;
}

export async function loadCustomerDashboard(fetcher = fetch, today = new Date()) {
  const [profileData, bookingData] = await Promise.all([
    requestData(fetcher, "/api/profile"),
    requestData(fetcher, "/api/bookings"),
  ]);

  let wishlistData = { wishlists: [] };
  let wishlistError = null;
  try {
    wishlistData = await requestData(fetcher, "/api/wishlists");
  } catch (error) {
    wishlistError = error instanceof Error ? error.message : "Could not load saved stays.";
  }

  const bookings = Array.isArray(bookingData?.bookings) ? bookingData.bookings : [];
  return {
    profile: profileData?.profile ?? null,
    bookings,
    wishlists: Array.isArray(wishlistData?.wishlists) ? wishlistData.wishlists : [],
    summary: summarizeCustomerBookings(bookings, today),
    error: null,
    wishlistError,
  };
}

export async function removeCustomerWishlist(fetcher = fetch, supplierHotelId) {
  if (typeof supplierHotelId !== "string" || !supplierHotelId.trim()) {
    throw new TypeError("A saved supplier hotel ID is required");
  }

  const data = await requestData(fetcher, "/api/wishlists", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ supplierHotelId }),
  });

  return data?.removed === true;
}
