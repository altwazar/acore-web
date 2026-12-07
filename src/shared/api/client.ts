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
}

// GET a JSON endpoint of acore-api: successful bodies are the `{"data","meta"}`
// envelope validated by the feature's zod schema; failures become ApiError with
// the RFC 9457 problem body (synthesized from the status when the body is not a
// problem document). Aborts re-throw AbortError untouched.
export async function apiGet<T>(
  path: string,
  response: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      signal: options.signal,
      headers: { accept: 'application/json' },
    });
  } catch (err) {
    // Aborts must reach TanStack Query as AbortError; jsdom and Node core use
    // different DOMException classes, so compare by name.
    if (err instanceof Error && err.name === 'AbortError') throw err;
    throw new TransportError(`request to ${path} failed`, { cause: err });
  }
  if (!res.ok) {
    throw new ApiError(res.status, await readProblem(res));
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
