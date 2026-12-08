import assert from "node:assert/strict";
import test from "node:test";

import { loadCustomerEnquiries } from "../src/lib/services/enquiries/customer-enquiries.mjs";

test("customer enquiries API authenticates first and queries only the authenticated owner", async () => {
  const calls = [];
  const payload = await loadCustomerEnquiries({
    authenticate: async () => ({ id: "customer-1", email: "private@example.test" }),
    listCustomerEnquiries: async (userId) => {
      calls.push(userId);
      return [{
        id: "enquiry-1",
        user_id: "customer-1",
        subject: "Booking support",
        message: "Please help with my booking.",
        status: "awaiting_customer",
        admin_notes: "internal note",
        email: "private@example.test",
        created_at: "2026-12-08T09:00:00Z",
        responses: [{
          id: "reply-1",
          response_text: "We are checking this for you.",
          created_at: "2026-12-08T09:30:00Z",
          admin_id: "private-admin-id",
          email_status: "not_configured",
        }],
      }];
    },
  });

  assert.deepEqual(calls, ["customer-1"]);
  assert.deepEqual(payload, {
    enquiries: [{
      id: "enquiry-1",
      subject: "Booking support",
      message: "Please help with my booking.",
      createdAt: "2026-12-08T09:00:00Z",
      status: "awaiting_customer",
      responses: [{
        id: "reply-1",
        message: "We are checking this for you.",
        createdAt: "2026-12-08T09:30:00Z",
      }],
    }],
  });
});

test("customer enquiries API never queries data when authentication fails", async () => {
  let queryCalled = false;
  await assert.rejects(loadCustomerEnquiries({
    authenticate: async () => { throw new Error("sign in required"); },
    listCustomerEnquiries: async () => { queryCalled = true; return []; },
  }), /sign in required/);
  assert.equal(queryCalled, false);
});
