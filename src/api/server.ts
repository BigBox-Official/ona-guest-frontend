import 'server-only';
import { headers } from 'next/headers';
import { ApiError } from './errors';

type Result<D> = { data?: D; error?: unknown; response?: Response };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const TROUBLE = "We're having trouble on our side. Try again in a moment.";

async function settle<D>(call: Promise<Result<D>>): Promise<{ data?: D; response: Response; error: Record<string, unknown> }> {
  let result: Result<D>;
  try {
    result = await call;
  } catch {
    // Network failure or the API being down: never leak the address or the cause.
    throw new ApiError(503, 'UNAVAILABLE', TROUBLE);
  }
  const { response } = result;
  if (!response) throw new ApiError(503, 'UNAVAILABLE', TROUBLE);
  return { data: result.data, response, error: isRecord(result.error) ? result.error : {} };
}

function fail(response: Response, e: Record<string, unknown>): never {
  const retry = Number(response.headers.get('retry-after') ?? e.retryAfter);
  throw new ApiError(
    response.status,
    typeof e.code === 'string' ? e.code : 'ERROR',
    typeof e.message === 'string' ? e.message : TROUBLE, // the API's own words, shown as is
    typeof e.field === 'string' ? e.field : undefined,
    Number.isFinite(retry) ? retry : undefined,
  );
}

/**
 * The one place the success envelope (`{ success, statusCode, message, data }`) is unwrapped. Pass an SDK
 * call; get its `data` back typed from the generated SDK, or an ApiError carrying the API's `message`.
 */
export async function unwrap<D extends { data?: unknown }>(call: Promise<Result<D>>): Promise<NonNullable<D['data']>> {
  const { data, response, error } = await settle(call);
  if (!response.ok || !data) fail(response, error);
  return data.data as NonNullable<D['data']>;
}

/** For the calls that answer 204 with no body. */
export async function unwrapEmpty(call: Promise<Result<unknown>>): Promise<void> {
  const { response, error } = await settle(call);
  if (!response.ok) fail(response, error);
}

/**
 * What the API needs from the guest's own request: the unlock cookie, the User-Agent (the crawler
 * check on opens) and the client IP (rate limits). Reading headers makes a render dynamic, so cached
 * open-link fetches don't call this. Tokens are never logged here.
 */
export async function guestHeaders(): Promise<Record<string, string>> {
  const h = await headers();
  const out: Record<string, string> = {};
  for (const name of ['cookie', 'user-agent', 'x-forwarded-for', 'x-real-ip']) {
    const v = h.get(name);
    if (v) out[name] = v;
  }
  return out;
}
