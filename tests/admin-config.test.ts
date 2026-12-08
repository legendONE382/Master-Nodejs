import assert from "node:assert/strict";
import test from "node:test";
import { getConfiguredAdminEmail, isConfiguredSiteAdmin } from "../src/lib/site-settings.ts";

test("only the configured admin email is recognized, case-insensitively", () => {
  const previous = process.env.SITE_ADMIN_EMAIL;
  try {
    delete process.env.SITE_ADMIN_EMAIL;
    assert.equal(isConfiguredSiteAdmin("owner@example.test"), false);

    process.env.SITE_ADMIN_EMAIL = " Owner@Example.Test ";
    assert.equal(getConfiguredAdminEmail(), "owner@example.test");
    assert.equal(isConfiguredSiteAdmin("OWNER@example.test"), true);
    assert.equal(isConfiguredSiteAdmin("other@example.test"), false);
  } finally {
    if (previous === undefined) delete process.env.SITE_ADMIN_EMAIL;
    else process.env.SITE_ADMIN_EMAIL = previous;
  }
});
