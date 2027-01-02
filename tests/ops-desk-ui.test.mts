import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/ops/desk.css", import.meta.url), "utf8");

test("desk phone CSS gives details summaries a 44px minimum tap target", () => {
  const match = css.match(/\.ops-desk\s+\.ops-card\s*>\s*summary\s*\{([^}]*)\}/);
  assert.ok(match, "missing .ops-desk .ops-card > summary rule");
  const height = match[1].match(/min-height\s*:\s*(\d+)px/);
  assert.ok(height, "missing min-height in .ops-desk .ops-card > summary");
  assert.ok(Number(height[1]) >= 44, `summary tap target ${height[1]}px is below 44px`);
});
