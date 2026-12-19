import test from "node:test";
import assert from "node:assert/strict";
import { lock, unlock } from "./encryption.mts";

test("encrypted export rejects wrong password and changes", async () => {
  const file = await lock("family", "example password");
  assert.equal(await unlock(file, "example password"), "family");
  await assert.rejects(unlock(file, "incorrect"));
  await assert.rejects(unlock(file.slice(0, -1), "example password"));
});
