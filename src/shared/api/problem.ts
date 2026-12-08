import { z } from 'zod';

// RFC 9457 error body of acore-api (components.schemas.Problem in the contract).
export const ProblemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number(),
  detail: z.string().optional(),
  instance: z.string().optional(),
});

export type Problem = z.infer<typeof ProblemSchema>;

// HTTP error carrying the RFC 9457 body; message prefers `detail` (human text).
export class ApiError extends Error {
  readonly status: number;
  readonly problem: Problem;
  // `Retry-After` in seconds, when the server sent one (the login throttle
  // answers 429 with it); undefined otherwise.
  readonly retryAfterSeconds?: number;

  constructor(status: number, problem: Problem, retryAfterSeconds?: number) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
