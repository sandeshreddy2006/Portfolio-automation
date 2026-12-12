import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateTemplateCss } from './check-template-css.mjs';

test('color variables remain valid inside declaration values', () => {
  assert.doesNotThrow(() => validateTemplateCss('.brand { white-space: nowrap; color: var(--pf-color-c-ffffff, #ffffff); }'));
});
test('rejects a color variable accidentally substituted into white-space', () => {
  assert.throws(() => validateTemplateCss('.brand { var(--pf-color-c-ffffff, #ffffff)-space: nowrap; }'), /Invalid CSS property|Unknown word/);
});
