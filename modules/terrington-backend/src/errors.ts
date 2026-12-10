import Anthropic from '@anthropic-ai/sdk'

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export function describeError(e: unknown): { status: number; message: string } {
  if (e instanceof HttpError) return { status: e.status, message: e.message }
  if (e instanceof Anthropic.RateLimitError) {
    return { status: 429, message: 'Claude is rate limited right now. Try again shortly.' }
  }
  if (e instanceof Anthropic.AuthenticationError) {
    return { status: 502, message: 'The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.' }
  }
  if (e instanceof Anthropic.APIError) {
    return { status: 502, message: `Claude API error (${e.status}): ${e.message}` }
  }
  console.error(e)
  return { status: 500, message: 'Unexpected server error.' }
}
