import { createHonoApp } from '@/backend/hono/app';

const app = createHonoApp();

export const GET = async (request: Request) => {
  const url = new URL(request.url);
  const newPath = url.pathname.replace('/api', '');
  url.pathname = newPath;

  const modifiedRequest = new Request(url.toString(), {
    method: request.method,
    headers: request.headers,
  });

  return await app.fetch(modifiedRequest);
};

export const POST = async (request: Request) => {
  const body = await request.text();
  const url = new URL(request.url);
  const newPath = url.pathname.replace('/api', '');
  url.pathname = newPath;

  const modifiedRequest = new Request(url.toString(), {
    method: request.method,
    headers: request.headers,
    body: body,
  });

  return await app.fetch(modifiedRequest);
};

export const runtime = 'nodejs';

