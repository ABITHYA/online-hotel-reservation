import assert from "node:assert/strict";
import test from "node:test";
import {
  canShowAdminNavigation,
  mapAuthMeResponse,
} from "../src/lib/services/auth/auth-session-view.mjs";

const authenticatedPayload = (role = "customer") => ({
  success: true,
  data: {
    user: { id: "user-1", email: "traveler@example.test" },
    profile: { full_name: "Asha Raman", phone: "+919876543210", role },
  },
});

test("guest and expired Supabase sessions resolve to guest navigation", () => {
  const guest = mapAuthMeResponse(401, {
    success: false,
    error: { code: "UNAUTHENTICATED", message: "Please sign in" },
  });
  assert.equal(guest.authStatus, "guest");
  assert.equal(guest.user, null);
  assert.equal(guest.profile, null);
  assert.equal(canShowAdminNavigation(guest.authStatus, guest.profile), false);
});

test("restored customer session uses only server profile data and has no fake trust or loyalty data", () => {
  const customer = mapAuthMeResponse(200, authenticatedPayload());
  assert.equal(customer.authStatus, "authenticated");
  assert.equal(customer.user.email, "traveler@example.test");
  assert.equal(customer.profile.full_name, "Asha Raman");
  assert.equal(customer.profile.firstName, "Asha");
  assert.equal(customer.profile.lastName, "Raman");
  assert.equal(Object.hasOwn(customer.profile, "verification"), false);
  assert.equal(Object.hasOwn(customer.profile, "loyalty"), false);
  assert.equal(canShowAdminNavigation(customer.authStatus, customer.profile), false);
});

test("profile lookup failure does not turn a validated session into an auth failure", () => {
  const session = mapAuthMeResponse(200, {
    success: true,
    data: {
      user: { id: "user-1", email: "traveler@example.test" },
      profile: null,
      profileError: "Your account is signed in, but profile details could not be loaded.",
    },
  });
  assert.equal(session.authStatus, "authenticated");
  assert.equal(session.user.email, "traveler@example.test");
  assert.equal(session.profile, null);
  assert.match(session.error, /profile details could not be loaded/i);
});

test("only the server-returned admin profile role enables admin navigation", () => {
  const admin = mapAuthMeResponse(200, authenticatedPayload("admin"));
  assert.equal(canShowAdminNavigation(admin.authStatus, admin.profile), true);

  const customerWithUntrustedMetadata = mapAuthMeResponse(200, {
    ...authenticatedPayload("customer"),
    data: {
      ...authenticatedPayload("customer").data,
      user: { ...authenticatedPayload("customer").data.user, user_metadata: { role: "admin" } },
    },
  });
  assert.equal(canShowAdminNavigation(customerWithUntrustedMetadata.authStatus, customerWithUntrustedMetadata.profile), false);
  assert.equal(canShowAdminNavigation("guest", { role: "admin" }), false);
});

test("failed authentication lookup stays in an explicit error state, not guest or customer state", () => {
  const failed = mapAuthMeResponse(503, {
    success: false,
    error: { message: "Authentication service unavailable" },
  });
  assert.equal(failed.authStatus, "error");
  assert.equal(failed.user, null);
  assert.equal(canShowAdminNavigation(failed.authStatus, { role: "admin" }), false);
});

test("a successful logout followed by session refresh resolves to guest", () => {
  const afterSignOut = mapAuthMeResponse(401, {
    success: false,
    error: { code: "UNAUTHENTICATED" },
  });
  assert.equal(afterSignOut.authStatus, "guest");
  assert.equal(afterSignOut.profile, null);
});
