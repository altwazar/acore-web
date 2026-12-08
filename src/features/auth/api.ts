import { apiRequest } from '../../shared/api/client';
import { TokenResponseSchema, type TokenCard } from './dto';

// The public route — it is the one that issues the token, so no Authorization
// header and no session go into this call. A wrong pair answers 401, a locked,
// banned or bot account 403, the login throttle 429 with Retry-After.
export function fetchToken(username: string, password: string): Promise<TokenCard> {
  return apiRequest('/api/v1/auth/token', TokenResponseSchema, {
    method: 'POST',
    body: { username, password },
  }).then((response) => response.data);
}
