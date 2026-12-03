import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import {
  dropGibberishGmail,
  gmailHasManyDots,
  issueSignupStamp,
  looksLikeGibberishName,
  readSignupStamp,
  signupLimited,
} from './signup-guard';

const stampEnv = { BETTER_AUTH_SECRET: 'unit-test-auth-secret-only' };

function withStampEnv(run: () => void): void {
  const priorAuth = process.env.BETTER_AUTH_SECRET;
  const priorNeon = process.env.NEON_AUTH_COOKIE_SECRET;
  process.env.BETTER_AUTH_SECRET = stampEnv.BETTER_AUTH_SECRET;
  delete process.env.NEON_AUTH_COOKIE_SECRET;
  try {
    run();
  } finally {
    if (priorAuth === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = priorAuth;
    if (priorNeon === undefined) delete process.env.NEON_AUTH_COOKIE_SECRET;
    else process.env.NEON_AUTH_COOKIE_SECRET = priorNeon;
  }
}

test('ordinary names are not gibberish', () => {
  for (const name of ['Jake', 'John Giacon', 'Mary-Jane', 'Christopher McAllister', 'DeAndre Hopkins', 'Szczytnicki']) {
    assert.equal(looksLikeGibberishName(name), false, name);
  }
});

test('long mixed-case names with no vowels are gibberish', () => {
  assert.equal(looksLikeGibberishName('kJdHfGwPqLmNbV'), true);
  assert.equal(looksLikeGibberishName('XqZvTpNmLrWkHyB'), true);
});

test('gmail dots are counted only for gmail.com and only at 3+', () => {
  assert.equal(gmailHasManyDots('a.b.c.d@gmail.com'), true);
  assert.equal(gmailHasManyDots('A.B.C.D@gmail.com'), true);
  assert.equal(gmailHasManyDots('a.b.c@gmail.com'), false);
  assert.equal(gmailHasManyDots('john.smith@gmail.com'), false);
  assert.equal(gmailHasManyDots('a.b.c.d@example.com'), false);
});

test('both the name and the gmail pattern are required', () => {
  assert.equal(dropGibberishGmail('kJdHfGwPqLmNbV', 'a.b.c.d@gmail.com'), true);
  assert.equal(dropGibberishGmail('Jake', 'a.b.c.d@gmail.com'), false);
  assert.equal(dropGibberishGmail('kJdHfGwPqLmNbV', 'jake@example.com'), false);
});

test('a signed stamp rejects anything faster than 3 seconds', () => {
  withStampEnv(() => {
    const now = 1_700_000_000_000;
    const stamp = issueSignupStamp(now);
    assert.equal(readSignupStamp(stamp, now + 1000), 'fast');
    assert.equal(readSignupStamp(stamp, now + 3000), 'ok');
    assert.equal(readSignupStamp('1.nope', now + 5000), 'bad');
  });
});

test('signup stamp uses BETTER_AUTH_SECRET when legacy cookie secret is unset', () => {
  withStampEnv(() => {
    const now = 1_700_000_000_000;
    const stamp = issueSignupStamp(now);
    assert.equal(readSignupStamp(stamp, now + 5000), 'ok');
  });
});

test('signup stamp rejects forgery with the old public constant', () => {
  withStampEnv(() => {
    const now = 1_700_000_000_000;
    const sig = createHmac('sha256', 'bannquet-signup').update(String(now)).digest('base64url');
    assert.equal(readSignupStamp(`${now}.${sig}`, now + 5000), 'bad');
  });
});

test('signup stamp requires a server secret', () => {
  const priorAuth = process.env.BETTER_AUTH_SECRET;
  const priorNeon = process.env.NEON_AUTH_COOKIE_SECRET;
  delete process.env.BETTER_AUTH_SECRET;
  delete process.env.NEON_AUTH_COOKIE_SECRET;
  try {
    assert.throws(() => issueSignupStamp(), { message: /not configured/ });
    assert.equal(readSignupStamp('1.fake', Date.now()), 'bad');
  } finally {
    if (priorAuth === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = priorAuth;
    if (priorNeon === undefined) delete process.env.NEON_AUTH_COOKIE_SECRET;
    else process.env.NEON_AUTH_COOKIE_SECRET = priorNeon;
  }
});

test('five sign-ups an hour from one address are allowed', () => {
  const ip = `test-${Date.now()}`;
  const start = 1_800_000_000_000;
  for (let i = 0; i < 5; i += 1) assert.equal(signupLimited(ip, start + i), false);
  assert.equal(signupLimited(ip, start + 10), true);
  assert.equal(signupLimited(ip, start + 60 * 60 * 1000 + 11), false);
});
