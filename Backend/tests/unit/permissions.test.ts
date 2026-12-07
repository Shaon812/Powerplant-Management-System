import { describe, expect, it } from 'vitest';
import {
  ALL_PERMISSION_KEYS,
  PERMISSION_DEFINITIONS,
  ROLE_DEFINITIONS,
} from '../../src/config/permissions.ts';

describe('permission catalog', () => {
  it('has unique permission keys', () => {
    expect(new Set(ALL_PERMISSION_KEYS).size).toBe(ALL_PERMISSION_KEYS.length);
  });

  it('keeps resource:action keys aligned with their fields', () => {
    for (const permission of PERMISSION_DEFINITIONS) {
      expect(permission.key).toBe(`${permission.resource}:${permission.action}`);
      expect(permission.description.length).toBeGreaterThan(0);
    }
  });

  it('only references known permissions in role definitions', () => {
    const known = new Set(ALL_PERMISSION_KEYS);

    for (const role of ROLE_DEFINITIONS) {
      if (role.permissions[0] === '*') continue;
      for (const key of role.permissions) {
        expect(known.has(key), `${role.code} references unknown permission ${key}`).toBe(true);
      }
    }
  });

  it('defines unique role codes', () => {
    const codes = ROLE_DEFINITIONS.map((role) => role.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
