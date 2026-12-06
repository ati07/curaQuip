import { NextResponse } from 'next/server';

export const ok = (data: unknown) => NextResponse.json(data);
export const created = (data: unknown) => NextResponse.json(data, { status: 201 });
export const notFound = (message = 'Not found') =>
  NextResponse.json({ error: message }, { status: 404 });
export const badRequest = (message = 'Bad request') =>
  NextResponse.json({ error: message }, { status: 400 });
export const unauthorized = (message = 'Unauthorized') =>
  NextResponse.json({ error: message }, { status: 401 });

/** Wraps a handler so unexpected errors return a 500 JSON envelope instead of crashing. */
export async function handle<T>(fn: () => Promise<T>): Promise<Response> {
  try {
    const result = await fn();
    if (result instanceof Response) return result;
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[api]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
