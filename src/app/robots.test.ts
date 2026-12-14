import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import robots from '@/app/robots';

describe('robots.txt', () => {
  const rules = [robots().rules].flat();

  test('shuts out SEO scrapers entirely', () => {
    const blocked = rules.find((rule) => rule.disallow === '/');
    assert.ok(blocked);
    const agents = [blocked.userAgent].flat();
    for (const agent of ['PetalBot', 'SemrushBot', 'AhrefsBot', 'MJ12bot']) assert.ok(agents.includes(agent), agent);
  });

  test('leaves search engines and AI assistants allowed', () => {
    const everyone = rules.find((rule) => rule.userAgent === '*');
    assert.ok(everyone);
    assert.equal(everyone.disallow, undefined);
    const blockedAgents = rules.filter((rule) => rule.disallow === '/').flatMap((rule) => [rule.userAgent].flat());
    for (const agent of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'GPTBot', 'ChatGPT-User']) {
      assert.ok(!blockedAgents.includes(agent), agent);
    }
  });
});
