import "server-only";
import { AppError } from "@/lib/utils/errors";
import { resolveLiteapiConfiguration } from "./configuration.mjs";

export function getLiteapiConfig() {
  try {
    return resolveLiteapiConfiguration(process.env, process.env.NODE_ENV);
  } catch (error) {
    const missingEnvironmentVariables = [];
    if (!process.env.LITEAPI_API_KEY?.trim()) missingEnvironmentVariables.push("LITEAPI_API_KEY");
    const isProductionDeployment = process.env.VERCEL_ENV
      ? process.env.VERCEL_ENV === "production"
      : process.env.NODE_ENV === "production";
    if (isProductionDeployment && !process.env.LITEAPI_MODE?.trim()) {
      missingEnvironmentVariables.push("LITEAPI_MODE");
    }

    // Emit useful deployment diagnostics without logging keys, URLs, or values.
    console.error("[liteapi] configuration error", {
      code: error?.code || "CONFIG_INVALID",
      missingEnvironmentVariables,
      apiKeyPresent: Boolean(process.env.LITEAPI_API_KEY?.trim()),
      modeConfigured: Boolean(process.env.LITEAPI_MODE?.trim()),
      baseUrlConfigured: Boolean(process.env.LITEAPI_BASE_URL?.trim()),
      bookingBaseUrlConfigured: Boolean(process.env.LITEAPI_BOOK_BASE_URL?.trim()),
      productionDeployment: isProductionDeployment,
    });

    throw new AppError(
      error?.code || "CONFIG_INVALID",
      error?.message || "Hotel supplier configuration is invalid",
      500
    );
  }
}
