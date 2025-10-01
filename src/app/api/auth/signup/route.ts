import { createHonoApp } from '@/backend/hono/app';

console.log('[API Route File] /api/auth/signup/route.ts loaded');

const app = createHonoApp();

export const POST = async (request: Request) => {
  console.log('[Next.js API Route] POST /api/auth/signup called');
  console.log('[Next.js API Route] Original URL:', request.url);
  
  try {
    // Request body 읽기
    const body = await request.text();
    console.log('[Next.js API Route] Request body:', body);
    
    // /api 접두사를 제거한 새로운 URL 생성
    const url = new URL(request.url);
    const newPath = url.pathname.replace('/api', '');
    url.pathname = newPath;
    
    console.log('[Next.js API Route] Modified path for Hono:', newPath);
    
    // 새로운 Request 객체 생성
    const modifiedRequest = new Request(url.toString(), {
      method: request.method,
      headers: request.headers,
      body: body,
    });
    
    // Hono 앱으로 요청 전달
    const response = await app.fetch(modifiedRequest);
    console.log('[Next.js API Route] Hono response status:', response.status);
    
    // 응답 내용 확인
    const responseText = await response.text();
    console.log('[Next.js API Route] Hono response:', responseText);
    
    return new Response(responseText, {
      status: response.status,
      headers: response.headers,
    });
  } catch (error) {
    console.error('[Next.js API Route] Error:', error);
    console.error('[Next.js API Route] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return new Response(JSON.stringify({ 
      error: 'Internal server error',
      message: error instanceof Error ? error.message : String(error)
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const runtime = 'nodejs';

