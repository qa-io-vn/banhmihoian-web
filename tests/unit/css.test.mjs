// The stylesheet, read as text. ISTQB: static analysis of rules that a browser test cannot see until somebody tabs through the
// page (focus.spec.js does that); each case here names the fault it keeps out.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const css = readFileSync(path.join(root, 'src', 'css', 'main.css'), 'utf8');
const pan = readFileSync(path.join(root, 'src', 'css', 'pan.css'), 'utf8');
/** The declarations of every rule whose selector list is exactly `selector`, joined (null when there is none). */
const rule = (selector) => {
  const re = new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*{([^}]*)}`, 'g');
  const all = [...css.matchAll(re)].map((m) => m[2]);
  return all.length ? all.join(' ') : null;
};

describe('the focus ring has a colour of its own', () => {
  test(':focus-visible draws a solid ring of at least 3 px in --ring', () => {
    const d = rule(':focus-visible');
    assert.ok(d, 'rule exists');
    assert.match(d, /outline:\s*3px solid var\(--ring\)/);
  });

  test('no outline anywhere takes the text colour of its element (a filled button has its ground as text colour: the ring vanished)', () => {
    for (const m of (css + pan).matchAll(/outline(-color)?:[^;}]*/g)) assert.doesNotMatch(m[0], /currentColor/i, m[0]);
  });

  test('--ring is set for every ground: paper (:root), the red field, head and foot, the dark-red panels', () => {
    assert.match(rule(':root') ?? '', /--ring:\s*var\(--ink\)/);
    assert.match(rule('.field, .site-header, .site-footer') ?? '', /--ring:\s*var\(--field-ink\)/);
    assert.match(rule('.o.feat, .row.feat') ?? '', /--ring:\s*var\(--panel-ink\)/);
  });

  test('the two controls whose ring lies on a ground of their own say so: the skip link and the language switch', () => {
    assert.match(rule('.skip:focus-visible') ?? '', /outline-color:\s*var\(--field-ink\)/);
    assert.match(rule(".lang a[aria-current='true']:focus-visible") ?? '', /outline-color:\s*var\(--field\)/);
  });
});

describe('small controls keep a finger-sized width', () => {
  test('the short links of the head and the foot (the English "Menu") are at least 44 px wide', () => {
    assert.match(rule('.nav-panel ul a') ?? '', /min-width:\s*44px/);
    assert.match(rule('.foot-links a') ?? '', /min-width:\s*44px/);
  });
});
