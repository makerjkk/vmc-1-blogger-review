import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/constants/env";
import type { Database } from "./types";

type WritableCookieStore = ReturnType<typeof cookies> & {
  set?: (options: {
    name: string;
    value: string;
    path?: string;
    expires?: Date;
    maxAge?: number;
    httpOnly?: boolean;
    sameSite?: "lax" | "strict" | "none";
    secure?: boolean;
  }) => void;
};

export const createSupabaseServerClient = async (): Promise<
  SupabaseClient<Database>
> => {
  const cookieStore = cookies() as WritableCookieStore;

  const client = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          try {
            return (cookieStore as any).getAll?.() ?? [];
          } catch (_) {
            return [];
          }
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              if (typeof (cookieStore as any).set === "function") {
                (cookieStore as any).set({ name, value, ...(options ?? {}) });
              }
            });
          } catch (_) {
            // Server Component 컨텍스트에서는 무시
          }
        },
      },
    }
  );

  return client as unknown as SupabaseClient<Database>;
};
