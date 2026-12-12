/*
 * FakeHttp
 * Test double of the fetch of tauri-plugin-http: answers the planned responses in order (recorded
 * JSON from src/tests/fixtures/, an HTTP error, a broken body, a network failure) and records
 * every request. No test reaches the network.
 */

import type { HttpFetch } from '../../infrastructure/api/apiClient';

/** A recorded request */
interface RecordedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
  maxRedirections: number | undefined;
  hasTimeout: boolean;
}

/** A planned answer: a response, or the rejection of the plugin (it rejects with a string) */
type Planned = { status: number; body: string } | { reject: unknown };

/**
 * Fake HTTP client
 */
class FakeHttp {
  private readonly planned: Planned[] = [];
  readonly requests: RecordedRequest[] = [];

  /** Plans a JSON answer */
  replyJson(status: number, body: unknown): this {
    this.planned.push({ status, body: JSON.stringify(body) });
    return this;
  }

  /** Plans an answer whose body is the given text, JSON or not */
  replyText(status: number, body: string): this {
    this.planned.push({ status, body });
    return this;
  }

  /** Plans a failure of the request itself, like an absent network */
  rejectWith(error: unknown): this {
    this.planned.push({ reject: error });
    return this;
  }

  /** The fetch to give to an adapter */
  readonly fetch: HttpFetch = async (url, init) => {
    const headers = Object.fromEntries(new Headers(init.headers).entries());
    this.requests.push({
      url,
      method: init.method ?? 'GET',
      headers,
      body: typeof init.body === 'string' ? init.body : null,
      maxRedirections: init.maxRedirections,
      hasTimeout: init.signal instanceof AbortSignal,
    });
    const next = this.planned.shift();
    if (next === undefined) throw new Error(`FakeHttp: no answer planned for ${url}`);
    if ('reject' in next) throw next.reject;
    return new Response(next.body, { status: next.status, headers: { 'Content-Type': 'application/json' } });
  };
}

export { FakeHttp };
export type { RecordedRequest };
