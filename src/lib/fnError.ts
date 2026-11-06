// Supabase hides the real message when an edge function returns a non-2xx status.
// The function's JSON body (e.g. { error: "Missing contractId..." }) is on error.context.
export async function functionErrorMessage(error: unknown, fallback: string): Promise<string> {
  const response = (error as { context?: Response } | null)?.context;
  if (response && typeof response.json === 'function') {
    try {
      const body = await response.json();
      if (body?.error) return String(body.error);
    } catch {
      /* body was not JSON */
    }
  }
  return (error as Error | null)?.message || fallback;
}
