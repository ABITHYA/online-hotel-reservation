import assert from "node:assert/strict";
import test from "node:test";
import {
  CHECK_EMAIL_MESSAGE,
  getSignupUiOutcome,
  isRepeatedSignupError,
  toPublicSignupResult,
} from "../src/lib/services/auth/signup-result.mjs";

test("new account awaiting confirmation receives the neutral check-email result", () => {
  const result = toPublicSignupResult({
    user: { id: "new-id", identities: [{ identity_id: "identity-id" }] },
    session: null,
  });

  assert.deepEqual(result, { signedIn: false, nextStep: "check_email" });
});

test("check-email guidance explains link confirmation without claiming delivery", () => {
  assert.match(CHECK_EMAIL_MESSAGE, /click .*confirmation link/i);
  assert.match(CHECK_EMAIL_MESSAGE, /finish signing up/i);
  assert.match(CHECK_EMAIL_MESSAGE, /already have an account/i);
  assert.doesNotMatch(CHECK_EMAIL_MESSAGE, /six[- ]digit|otp|code was sent/i);
  assert.doesNotMatch(CHECK_EMAIL_MESSAGE, /confirmation link was sent/i);
});

test("existing confirmed obfuscated account gets the same public result", () => {
  const result = toPublicSignupResult({
    user: { id: "obfuscated-id", identities: [] },
    session: null,
  });

  assert.deepEqual(result, { signedIn: false, nextStep: "check_email" });
});

test("existing unconfirmed account retry gets the same public result", () => {
  const result = toPublicSignupResult({
    user: { id: "existing-id", identities: [{ identity_id: "identity-id" }] },
    session: null,
  });

  assert.deepEqual(result, { signedIn: false, nextStep: "check_email" });
  assert.doesNotMatch(CHECK_EMAIL_MESSAGE, /email (was )?sent/i);
});

test("duplicate signup errors are recognized for the same generic response", () => {
  assert.equal(isRepeatedSignupError({ code: "user_already_exists" }), true);
  assert.equal(isRepeatedSignupError({ code: "email_exists" }), true);
  assert.equal(isRepeatedSignupError({ code: "user_repeated_signup" }), true);
  assert.equal(isRepeatedSignupError({ code: "weak_password" }), false);
  assert.deepEqual(toPublicSignupResult(null), { signedIn: false, nextStep: "check_email" });
});

test("a real signup failure remains a failure state", () => {
  assert.deepEqual(
    getSignupUiOutcome(false, { success: false, error: { message: "Sign-ups are currently disabled" } }),
    { state: "failure", message: "Sign-ups are currently disabled" },
  );
  assert.deepEqual(
    getSignupUiOutcome(true, { success: true, data: { signedIn: true } }),
    { state: "signed_in" },
  );
});
