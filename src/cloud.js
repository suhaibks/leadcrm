import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloud = url && key ? createClient(url, key, {
  auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true },
}) : null;

export const googleEnabled = Boolean(cloud && import.meta.env.VITE_GOOGLE_AUTH_ENABLED === "true");

export async function signInWithGoogle() {
  if (!googleEnabled) throw new Error("Google sign-in isn't available yet.");
  const redirectTo = new URL("/auth/callback", window.location.origin).href;
  const { error } = await cloud.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  if (error) throw error;
}
