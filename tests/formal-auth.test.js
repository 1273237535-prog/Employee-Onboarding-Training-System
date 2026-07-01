const assert = require("node:assert/strict");
const test = require("node:test");

test("formal admin auth supports configured admin ids and roles", async () => {
  const { getCurrentUser, isAdminUser } = await import("../src/lib/auth.mjs");

  assert.equal(isAdminUser({ id: "admin-user" }, { FORMAL_ADMIN_USER_IDS: "admin-user" }), true);
  assert.equal(isAdminUser({ dingtalkUserId: "ding-admin" }, { FORMAL_ADMIN_USER_IDS: "ding-admin" }), true);
  assert.equal(isAdminUser({ unionId: "union-admin" }, { ADMIN_USER_IDS: "union-admin" }), true);
  assert.equal(isAdminUser({ role: "training_admin" }, {}), true);
  assert.equal(isAdminUser({ id: "learner-user", role: "learner" }, { FORMAL_ADMIN_USER_IDS: "admin-user" }), false);

  const currentUser = await getCurrentUser({ APP_ROLE: "admin" });
  assert.equal(currentUser.isAdmin, true);
});
