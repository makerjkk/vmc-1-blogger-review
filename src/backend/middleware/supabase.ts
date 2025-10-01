import { createMiddleware } from 'hono/factory';
import {
  contextKeys,
  type AppEnv,
} from '@/backend/hono/context';
import { createServiceClient } from '@/backend/supabase/client';

export const withSupabase = () =>
  createMiddleware<AppEnv>(async (c, next) => {
    const config = c.get(
      contextKeys.config,
    ) as AppEnv['Variables']['config'] | undefined;

    if (!config) {
      throw new Error('Application configuration is not available.');
    }

    // Request에서 쿠키 읽기
    const cookies = c.req.header('cookie') || '';
    
    const client = createServiceClient(config.supabase);
    
    // 쿠키에서 Supabase 세션 토큰 추출 및 설정
    if (cookies) {
      // Supabase auth token 쿠키 찾기
      const cookieTokenMatch = cookies.match(/sb-[^-]+-auth-token(?:\.0)?=([^;]+)/);
      
      if (cookieTokenMatch) {
        try {
          let encodedToken = cookieTokenMatch[1];
          
          // URL 디코딩
          encodedToken = decodeURIComponent(encodedToken);
          
          // base64로 시작하는 경우 base64 디코딩
          let tokenData;
          if (encodedToken.startsWith('base64-')) {
            const base64String = encodedToken.substring(7); // 'base64-' 제거
            const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
            tokenData = JSON.parse(decodedString);
          } else {
            // 이미 JSON 문자열인 경우
            tokenData = JSON.parse(encodedToken);
          }
          
          if (tokenData && tokenData.access_token) {
            await client.auth.setSession({
              access_token: tokenData.access_token,
              refresh_token: tokenData.refresh_token || '',
            });
            console.log('[Supabase Middleware] Session set successfully');
          }
        } catch (error) {
          console.error('[Supabase Middleware] Failed to parse session token:', error);
          // 세션 설정 실패해도 계속 진행 (service-role로 동작)
        }
      }
    }

    c.set(contextKeys.supabase, client);

    await next();
  });
