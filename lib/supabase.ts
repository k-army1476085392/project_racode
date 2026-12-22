import { createClient, type SupabaseClient } from "@supabase/supabase-js"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/**
 * Supabase 클라이언트. 환경 변수가 없으면 null 이고,
 * 그때는 앱이 브라우저 저장소(localStorage)로 동작합니다.
 */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key) : null
