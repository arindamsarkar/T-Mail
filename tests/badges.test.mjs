import test from "node:test";
import assert from "node:assert/strict";
import { getBadgeState } from "../demo/badges.js";

test("free verified accounts receive the standard badge", () => {
  const badge = getBadgeState({ verified: true, plan: "free" });
  assert.equal(badge.visible, true);
  assert.equal(badge.variant, "standard");
});

test("Plus changes style without changing verification status", () => {
  const free = getBadgeState({ verified: true, plan: "free" });
  const plus = getBadgeState({ verified: true, plan: "plus" });
  assert.equal(plus.visible, true);
  assert.equal(plus.variant, "premium");
  assert.equal(plus.verification, free.verification);
  assert.equal(plus.label, free.label);
  assert.notEqual(plus.membership, free.membership);
});

test("payment cannot create verification", () => {
  for (const verified of [false, undefined, null, 0, 1, "true", "verified", [], {}]) {
    const badge = getBadgeState({ verified, plan: "plus" });
    assert.equal(badge.visible, false);
    assert.equal(badge.variant, "none");
  }
});

test("absent input has no badge and unknown plans cannot produce premium styling", () => {
  assert.equal(getBadgeState().visible, false);
  for (const plan of [undefined, null, "", "PLUS", "premium", "expired", true, {}]) {
    const badge = getBadgeState({ verified: true, plan });
    assert.equal(badge.visible, true);
    assert.equal(badge.variant, "standard");
  }
});

test("membership ending keeps verification, revocation removes the badge", () => {
  assert.equal(getBadgeState({ verified: true, plan: "plus" }).variant, "premium");
  assert.equal(getBadgeState({ verified: true, plan: "free" }).variant, "standard");
  assert.equal(getBadgeState({ verified: false, plan: "plus" }).visible, false);
});
