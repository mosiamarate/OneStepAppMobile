import assert from "node:assert/strict";
import test from "node:test";

import { getAuthDestination } from "../src/features/auth/authPolicy.ts";

test("signed-out users are sent to login", () => {
  assert.equal(getAuthDestination(null), "/login");
});

test("signed-in users must verify their email before the dashboard", () => {
  assert.equal(getAuthDestination({ emailVerified: false }), "/verify-email");
});

test("verified users can enter the dashboard", () => {
  assert.equal(getAuthDestination({ emailVerified: true }), "/dashboard");
});
