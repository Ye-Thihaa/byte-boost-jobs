import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "job_seeker" | "company";

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => { sub.subscription.unsubscribe(); };
  }, []);
  return { session, user: session?.user ?? null, loading };
}

export function useUserRole(user: User | null) {
  return useQuery({
    queryKey: ["user_role", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<AppRole | null> => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return (data?.role as AppRole) ?? null;
    },
  });
}
