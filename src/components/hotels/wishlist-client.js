let savedSupplierIdsPromise;

export function getSavedSupplierHotelIds() {
  if (!savedSupplierIdsPromise) {
    savedSupplierIdsPromise = fetch("/api/wishlists", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        let payload;
        try {
          payload = await response.json();
        } catch {
          throw new Error("Could not read your saved hotels.");
        }
        if (!response.ok || payload?.success !== true) {
          const error = new Error(payload?.error?.message || "Could not load saved hotels.");
          error.status = response.status;
          throw error;
        }
        const items = Array.isArray(payload.data?.wishlists) ? payload.data.wishlists : [];
        return new Set(items.map((item) => item.supplierHotelId).filter(Boolean));
      })
      .catch((error) => {
        savedSupplierIdsPromise = null;
        throw error;
      });
  }
  return savedSupplierIdsPromise.then((ids) => new Set(ids));
}

export function invalidateSavedSupplierHotelIds() {
  savedSupplierIdsPromise = null;
}
