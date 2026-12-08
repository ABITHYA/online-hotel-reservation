const DEFAULT_BASE_URL = "https://api.liteapi.travel/v3.0";

export class LiteapiConfigurationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "LiteapiConfigurationError";
    this.code = code;
  }
}

function cleanBase(value, name) {
  if (!value) return null;

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new LiteapiConfigurationError("CONFIG_INVALID", `${name} is not a valid URL`);
  }

  if (url.protocol !== "https:" || !url.hostname.endsWith("liteapi.travel")) {
    throw new LiteapiConfigurationError(
      "CONFIG_INVALID",
      `${name} must be an https liteapi.travel URL`
    );
  }

  return url.toString().replace(/\/+$/, "");
}

export function resolveLiteapiConfiguration(env = {}, nodeEnv = "development") {
  const apiKey = typeof env.LITEAPI_API_KEY === "string" ? env.LITEAPI_API_KEY.trim() : "";
  const configuredMode = typeof env.LITEAPI_MODE === "string" ? env.LITEAPI_MODE.trim() : "";
  const deploymentEnv = typeof env.VERCEL_ENV === "string" ? env.VERCEL_ENV.trim().toLowerCase() : "";
  const isProduction = deploymentEnv ? deploymentEnv === "production" : nodeEnv === "production";

  if (!apiKey) {
    throw new LiteapiConfigurationError("CONFIG_MISSING", "Hotel supplier is not configured");
  }

  if (isProduction && !configuredMode) {
    throw new LiteapiConfigurationError(
      "CONFIG_MISSING",
      "LITEAPI_MODE must be explicitly configured in production"
    );
  }

  const mode = (configuredMode || "sandbox").toLowerCase();
  if (mode !== "sandbox" && mode !== "production") {
    throw new LiteapiConfigurationError("CONFIG_INVALID", "LITEAPI_MODE must be sandbox or production");
  }

  if (isProduction && mode !== "production") {
    throw new LiteapiConfigurationError(
      "CONFIG_INVALID",
      "Production deployments must explicitly use production supplier mode"
    );
  }

  if (mode === "sandbox" && !apiKey.startsWith("sand_")) {
    throw new LiteapiConfigurationError(
      "CONFIG_INVALID",
      "LITEAPI_MODE is sandbox but the key does not look like a sandbox key"
    );
  }

  if (mode === "production" && !isProduction) {
    throw new LiteapiConfigurationError(
      "CONFIG_INVALID",
      "Production supplier mode is blocked outside production"
    );
  }

  return {
    apiKey,
    mode,
    baseUrl: cleanBase(env.LITEAPI_BASE_URL, "LITEAPI_BASE_URL") ?? DEFAULT_BASE_URL,
    bookBaseUrl: cleanBase(env.LITEAPI_BOOK_BASE_URL, "LITEAPI_BOOK_BASE_URL"),
  };
}
