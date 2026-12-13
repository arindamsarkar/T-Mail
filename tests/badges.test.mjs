import test from 'node:test';
import assert from 'node:assert/strict';
import {getBadgeState} from '../demo/badges.js';

const sample = {verified: true, verificationKind: 'simulated'};

test('every plan shows exactly the same sample verification badge', () => {
  const free = getBadgeState({...sample, plan: 'free'});
  assert.equal(free.visible, true);
  assert.equal(free.variant, 'standard');
  for (const plan of ['plus', 'expired', 'premium', undefined, null, true, {}]) {
    assert.deepEqual(getBadgeState({...sample, plan}), free);
  }
  assert.equal(Object.hasOwn(free, 'membership'), false);
});

test('payment or truthy input never grants a verification badge', () => {
  for (const verified of [false, undefined, null, 0, 1, 'true', 'verified', [], {}]) {
    const badge = getBadgeState({verified, verificationKind: 'simulated', plan: 'plus'});
    assert.equal(badge.visible, false);
    assert.equal(badge.variant, 'none');
  }
});

test('an untyped boolean or provider-like state cannot become a sample identity claim', () => {
  assert.equal(getBadgeState().visible, false);
  for (const verificationKind of [undefined, null, 'identity', 'domain', 'digilocker', true]) {
    assert.equal(getBadgeState({verified: true, verificationKind, plan: 'plus'}).visible, false);
  }
});

test('membership changes preserve verification and revocation removes it', () => {
  assert.deepEqual(getBadgeState({...sample, plan: 'plus'}), getBadgeState({...sample, plan: 'free'}));
  assert.equal(getBadgeState({...sample, verified: false, plan: 'plus'}).visible, false);
});

test('sample evidence explains simulation, free verification and domain scope', () => {
  const badge = getBadgeState(sample);
  assert.match(badge.label, /simulated/i);
  assert.match(badge.explanation, /free and independent of Plus/);
  assert.match(badge.explanation, /not personal identity verification/);
  assert.equal(Object.isFrozen(badge), true);
});
