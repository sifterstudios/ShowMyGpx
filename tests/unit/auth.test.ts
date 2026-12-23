// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { safeNext } from '../../src/lib/auth';

it.each([
  [null, '/'], ['/pricing', '/pricing'], ['/success?session_id=1', '/success?session_id=1'],
  ['//[', '/'], ['/a/..//elsewhere', '/'], ['/sign-in?next=/pricing', '/'],
  ['https://evil.test', '/'], ['//evil.test', '/'], ['/\\evil.test', '/'], ['javascript:alert(1)', '/'],
])('safeNext(%s) is %s', (next, expected) => expect(safeNext(next)).toBe(expected));
