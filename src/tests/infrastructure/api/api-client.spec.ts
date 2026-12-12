/*
 * ApiClient tests: the parts the adapter tests do not reach on their own
 */

import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { ApiClient, hideSecrets } from '../../../infrastructure/api/apiClient';
import { FakeHttp } from '../../fakes/FakeHttp';
import { MemoryLogger } from '../../fakes/MemoryLogger';

describe('hideSecrets', () => {
  it('hides every occurrence, raw, URI-encoded and form-encoded', () => {
    const secret = 'a b/c+d';
    const text = `raw ${secret}, uri ${encodeURIComponent(secret)}, form a+b%2Fc%2Bd, again ${secret}`;
    expect(hideSecrets(text, [secret])).toBe('raw ***, uri ***, form ***, again ***');
  });

  it('ignores absent and empty secrets', () => {
    expect(hideSecrets('nothing to hide', [null, ''])).toBe('nothing to hide');
  });
});

describe('ApiClient', () => {
  const client = () => new ApiClient('rawg', 'RAWG', new FakeHttp().fetch, new MemoryLogger());

  it('lets a bug in a conversion through, instead of reporting it as an answer of the API', () => {
    expect(() => client().convert(() => { throw new TypeError('bug'); }, [])).toThrow(TypeError);
  });

  it('names the whole answer when it is not of the expected type', async () => {
    const error = (await client()
      .readJson(new Response('42'), z.array(z.number()), [])
      .catch((caught: Error) => caught)) as Error;
    expect(error.message).toContain('(answer: ');
  });
});
