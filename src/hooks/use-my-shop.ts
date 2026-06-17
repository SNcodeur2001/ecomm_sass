import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchMyShop } from "@/hooks/use-auth";

export function useMyShop() {
  return useQuery({
    queryKey: ["my-shop"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      return fetchMyShop(u.user.id);
    },
  });
}
