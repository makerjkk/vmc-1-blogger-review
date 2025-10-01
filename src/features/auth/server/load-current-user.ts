import "server-only";

import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";
import type { CurrentUserSnapshot } from "../types";

const mapUser = (user: User) => ({
  id: user.id,
  email: user.email,
  appMetadata: user.app_metadata ?? {},
  userMetadata: user.user_metadata ?? {},
});

/**
 * 서버 사이드에서 현재 사용자 정보를 로드
 * - 에러 발생 시 unauthenticated 상태로 fallback
 */
export const loadCurrentUser = async (): Promise<CurrentUserSnapshot> => {
  try {
    const supabase = await createSupabaseServerClient();
    const result = await supabase.auth.getUser();
    const user = result.data.user;

    if (user) {
      return {
        status: "authenticated",
        user: mapUser(user),
      };
    }

    return { status: "unauthenticated", user: null };
  } catch (error) {
    console.error('Failed to load current user:', error);
    return { status: "unauthenticated", user: null };
  }
};
