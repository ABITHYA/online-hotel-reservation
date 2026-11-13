import { liteapiRequest } from "@/lib/services/liteapi/client";
import { getLiteapiConfig } from "@/lib/services/liteapi/config";
import { ok, fail } from "@/lib/utils/response";

export const dynamic = "force-dynamic";

export async function GET(request) {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ success: false, error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404 });
  }

  try {
    const cfg = getLiteapiConfig(); // throws a safe error if the config is wrong
    const testCase = new URL(request.url).searchParams.get("case");
    const probe = { path: "/data/hotels", query: { countryCode: "SG", limit: 1 } }; // UNVERIFIED path

    // Error-handling tests
    if (testCase === "badpath") await liteapiRequest({ path: "/this-path-does-not-exist" });
    if (testCase === "timeout") await liteapiRequest({ ...probe, timeoutMs: 1 });

    const data = await liteapiRequest(probe);
    return ok({
      mode: cfg.mode,
      baseHost: new URL(cfg.baseUrl).host,
      topLevelKeys: Object.keys(data),
      sample: JSON.stringify(data).slice(0, 800), // real response shape, so we don't guess
    });
  } catch (e) {
    return fail(e);
  }
}