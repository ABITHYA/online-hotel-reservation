import { searchHotels, SEARCH_CURRENCY } from "@/lib/services/liteapi/search";
import { applyFilters } from "@/lib/services/liteapi/searchFilters";
import { validateSearchInput } from "@/lib/validation/search";
import { validateListingOptions } from "@/lib/validation/searchOptions";
import { assertSameOrigin, parseJson } from "@/lib/security/request";
import { rateLimit, getClientIp } from "@/lib/security/rateLimit";
import { AppError } from "@/lib/utils/errors";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    assertSameOrigin(request);

    const limit = rateLimit({
      key: `search:${getClientIp(request)}`,
      limit: 20,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      throw new AppError("RATE_LIMITED", "Too many searches. Please wait a moment", 429, {
        retryAfterSeconds: limit.retryAfter,
      });
    }

    const body = await parseJson(request);
    const input = validateSearchInput(body);
    const options = validateListingOptions(body);

    // The supplier result is cached by search parameters; filters and sort never trigger a new call
    const result = await searchHotels(input.search);
    const filtered = applyFilters(result.hotels, options.filters, options.sort);

    const total = filtered.length;
    const start = (input.page - 1) * input.limit;

    return ok({
      search: { ...input.search, currency: SEARCH_CURRENCY },
      hotels: filtered.slice(start, start + input.limit),
      meta: {
        total,
        unfilteredTotal: result.hotels.length,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(total / input.limit),
        sort: options.sort,
        appliedFilters: options.filters,
        fetchedAt: result.fetchedAt,
        skippedWithoutContent: result.skippedWithoutContent,
        skippedWithoutPrice: result.skippedWithoutPrice,
      },
    });
  } catch (e) {
    return fail(e);
  }
}