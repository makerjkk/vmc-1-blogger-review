"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/constants/env";
import type { Database } from "./types";

let client: SupabaseClient<Database> | null = null;

/**
 * Supabase 브라우저 클라이언트 싱글톤
 * - 환경 변수가 없으면 명확한 에러 메시지 제공
 * - 클라이언트는 한 번만 초기화됨
 */
export const getSupabaseBrowserClient = () => {
  if (!client) {
    try {
      if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        throw new Error(
          'Supabase 환경 변수가 설정되지 않았습니다. .env.local 파일을 확인하세요.'
        );
      }

      client = createBrowserClient<Database>(
        env.NEXT_PUBLIC_SUPABASE_URL,
        env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        }
      );
    } catch (error) {
      console.error('Supabase 클라이언트 초기화 실패:', error);
      throw error;
    }
  }

  return client;
};
