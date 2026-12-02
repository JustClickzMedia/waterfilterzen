// Checks the Meta Pixel ID format guard (the pixel never loads with a malformed ID).
import { test } from "node:test";
import assert from "node:assert/strict";
import { isMetaPixelId } from "../src/engine/tracking/meta-pixel.ts";

test("Meta Pixel IDs are 10-20 digits", () => {
  assert.equal(isMetaPixelId("1775806026908082"), true);
  assert.equal(isMetaPixelId(""), false);
  assert.equal(isMetaPixelId("G-H0RBX8YGL6"), false);
  assert.equal(isMetaPixelId("123"), false);
  assert.equal(isMetaPixelId("12345678901234567890123"), false);
  assert.equal(isMetaPixelId("1775806026908082<script>"), false);
});
