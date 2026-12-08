import { z } from 'zod';
import { ApiError, ProblemSchema, type Problem } from './problem';

// The request never reached a parsed HTTP response (server down, refused, reset).
export class TransportError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TransportError';
  }
}

export interface RequestOptions {
  signal?: AbortSignal;
  // GET reads; POST exists only for the auth routes of the contract.
  method?: 'GET' | 'POST';
  // JSON body to send; the client serializes it and sets the content type.
  body?: unknown;
  // Extra request headers, e.g. the Authorization of the auth feature.
  headers?: Record<string, string>;
}

// Call an endpoint of acore-api: successful bodies are the `{"data","meta"}`
// envelope validated by the feature's zod schema; failures become ApiError with
// the RFC 9457 problem body (synthesized from the status when the body is not a
// problem document). Aborts re-throw AbortError untouched.
export async function apiRequest<T>(
  path: string,
  response: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  const withBody = options.body !== undefined;
  let res: Response;
  try {
    res = await fetch(path, {
      method: options.method ?? 'GET',
      signal: options.signal,
      headers: {
        accept: 'application/json',
        ...(withBody ? { 'content-type': 'application/json' } : {}),
        ...options.headers,
      },
      ...(withBody ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch (err) {
    // Aborts must reach TanStack Query as AbortError; jsdom and Node core use
    // different DOMException classes, so compare by name.
    if (err instanceof Error && err.name === 'AbortError') throw err;
    throw new TransportError(`request to ${path} failed`, { cause: err });
  }
  if (!res.ok) {
    throw new ApiError(res.status, await readProblem(res), retryAfterSeconds(res));
  }
  const body: unknown = await res.json();
  return response.parse(body);
}

// Parse the problem body when present and valid; otherwise synthesize one so the
// caller always gets a Problem document.
async function readProblem(res: Response): Promise<Problem> {
  try {
    const parsed = ProblemSchema.safeParse(await res.json());
    if (parsed.success) return parsed.data;
  } catch {
    // Not JSON or unreadable: fall through to the synthesized document.
  }
  return { type: 'about:blank', title: res.statusText || 'Error', status: res.status };
}

// The contract sends Retry-After as an integer number of seconds; anything
// else (an HTTP-date, a malformed value) stays unknown rather than guessed.
function retryAfterSeconds(res: Response): number | undefined {
  const raw = res.headers.get('retry-after');
  return raw !== null && /^\d+$/.test(raw) ? Number(raw) : undefined;
}
