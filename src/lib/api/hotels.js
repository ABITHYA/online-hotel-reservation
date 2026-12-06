const jsonRequest = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response. Please try again.");
  }
  if (!response.ok || payload?.success === false) {
    const error = new Error(payload?.error?.message || "Something went wrong. Please try again.");
    error.code = payload?.error?.code;
    error.details = payload?.error?.details;
    error.status = response.status;
    throw error;
  }
  return payload?.data;
};

export const findDestinations = (query, signal) =>
  jsonRequest(`/api/hotels/destinations?q=${encodeURIComponent(query)}`, { signal });

export const searchHotels = (input, signal) =>
  jsonRequest("/api/hotels/search", { method: "POST", body: JSON.stringify(input), signal });

export const getHotel = (hotelId, signal) =>
  jsonRequest(`/api/hotels/${encodeURIComponent(hotelId)}`, { signal });

export const getHotelRates = (hotelId, stay, signal) =>
  jsonRequest(`/api/hotels/${encodeURIComponent(hotelId)}/rates`, {
    method: "POST", body: JSON.stringify(stay), signal,
  });

export const createPrebook = (offerToken, acceptChange = false) =>
  jsonRequest("/api/bookings/prebook", {
    method: "POST", body: JSON.stringify({ offerToken, acceptChange }),
  });

export const validateOffer = (offerToken) =>
  jsonRequest("/api/offers/validate", {
    method: "POST", body: JSON.stringify({ offerToken }),
  });

export const getPrebook = (id, signal) =>
  jsonRequest(`/api/bookings/prebook/${encodeURIComponent(id)}`, { signal });

export const confirmPrebook = (id) =>
  jsonRequest(`/api/bookings/prebook/${encodeURIComponent(id)}/confirm`, { method: "POST" });
