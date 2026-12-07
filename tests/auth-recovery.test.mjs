import assert from "node:assert/strict";
import test from "node:test";

import {
  getConfirmFailureDestination,
  getPasswordUpdateErrorMessage,
  getPasswordValidationError,
  resolveConfirmDestination,
  resolvePostAuthDestination,
} from "../src/app/auth/recovery-flow.mjs";

test("recovery token always redirects to the reset-password page", () => {
  assert.equal(resolveConfirmDestination("recovery", "/auth/reset-password"), "/auth/reset-password");
  assert.equal(resolveConfirmDestination("recovery", "https://attacker.example"), "/auth/reset-password");
});

test("email confirmation keeps safe local destinations and rejects external redirects", () => {
  assert.equal(resolveConfirmDestination("signup", "/hotels"), "/");
  assert.equal(resolveConfirmDestination("email", "/hotels?placeId=p1&checkIn=2027-01-10&checkOut=2027-01-12&adults=2&rooms=1"), "/hotels?placeId=p1&checkIn=2027-01-10&checkOut=2027-01-12&adults=2&rooms=1");
  assert.equal(resolveConfirmDestination("email", "https://attacker.example"), "/");
  assert.equal(resolveConfirmDestination("email", "//attacker.example"), "/");
  assert.equal(resolveConfirmDestination("email", "/\\attacker.example"), "/");
});

test("post-auth redirects keep valid searches and send incomplete hotel URLs home", () => {
  assert.equal(resolvePostAuthDestination(null), "/");
  assert.equal(resolvePostAuthDestination("/hotels"), "/");
  assert.equal(resolvePostAuthDestination("/hotels?placeId=p1&checkIn=2027-02-28&checkOut=2027-03-02&adults=2&rooms=1"), "/hotels?placeId=p1&checkIn=2027-02-28&checkOut=2027-03-02&adults=2&rooms=1");
  assert.equal(resolvePostAuthDestination("/hotels?placeId=p1&checkIn=2027-02-30&checkOut=2027-03-02&adults=2&rooms=1"), "/");
  assert.equal(resolvePostAuthDestination("/hotels?placeId=p1&checkIn=2027-02-28&checkOut=2027-03-02&adults=1&rooms=2"), "/");
});

test("PKCE confirmation codes keep safe redirects and recovery stays on the reset page", () => {
  assert.equal(resolveConfirmDestination(null, "/auth/reset-password", true), "/auth/reset-password");
  assert.equal(resolveConfirmDestination(null, "//attacker.example", true), "/");
  assert.equal(resolveConfirmDestination("recovery", "/hotels", true), "/auth/reset-password");
  assert.equal(resolveConfirmDestination("invite", "/hotels", true), null);
});

test("confirmation rejects unsupported token types", () => {
  assert.equal(resolveConfirmDestination("invite", "/auth/reset-password"), null);
  assert.equal(resolveConfirmDestination(null, "/"), null);
});

test("failed recovery confirmation returns to reset-link request", () => {
  assert.equal(getConfirmFailureDestination("recovery"), "/auth/forgot-password");
  assert.equal(getConfirmFailureDestination(null, "/auth/reset-password"), "/auth/forgot-password");
  assert.equal(getConfirmFailureDestination("signup"), "/auth/login?error=confirm_failed");
});

test("new password validation requires eight characters and an exact match", () => {
  assert.match(getPasswordValidationError("short", "short"), /at least 8/);
  assert.match(getPasswordValidationError("long-enough", "different"), /do not match/);
  assert.equal(getPasswordValidationError("long-enough", "long-enough"), null);
});

test("expired recovery sessions produce a safe renewal message", () => {
  assert.match(getPasswordUpdateErrorMessage({ code: "otp_expired" }), /invalid or has expired/i);
  assert.match(getPasswordUpdateErrorMessage({ status: 401 }), /invalid or has expired/i);
  assert.match(getPasswordUpdateErrorMessage({ code: "weak_password" }), /couldn't update your password/i);
});

test("the older /reset-password page is a recovery destination with its own retry page", () => {
  assert.equal(resolveConfirmDestination(null, "/reset-password", true), "/reset-password");
  assert.equal(getConfirmFailureDestination(null, "/reset-password"), "/forgot-password");
  assert.equal(getConfirmFailureDestination("recovery", "/reset-password"), "/forgot-password");
  assert.equal(resolveConfirmDestination("recovery", "/reset-password"), "/auth/reset-password");
});
