export function isRazorpayKeyAllowedForDeployment(keyId, { nodeEnv, vercelEnv } = {}) {
  if (typeof keyId !== "string" || !keyId.trim()) return false;

  const deploymentEnv = typeof vercelEnv === "string" ? vercelEnv.trim().toLowerCase() : "";
  const productionDeployment = deploymentEnv
    ? deploymentEnv === "production"
    : nodeEnv === "production";
  return productionDeployment
    ? keyId.startsWith("rzp_live_")
    : keyId.startsWith("rzp_test_");
}

export function canCreatePaymentOrderForSupplierMode(mode) {
  return mode === "sandbox";
}
