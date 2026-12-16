/**
 * Whether the app offers Claude AI: only when the server has an API key, or DEMO_MODE=1
 * asks for sample results. Without either (like the public site), scanning uses My model only.
 */
export function claudeAvailable(env: Record<string, string | undefined>): boolean {
  return Boolean(env.ANTHROPIC_API_KEY) || env.DEMO_MODE === "1";
}
