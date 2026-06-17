import { supabase } from "@/integrations/supabase/client";

export function getProductImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  // Private bucket but anon SELECT allowed via policy: build object URL directly
  const base = import.meta.env.VITE_SUPABASE_URL;
  return `${base}/storage/v1/object/public/products/${path}`;
}

export async function uploadProductImage(file: File, userId: string): Promise<string> {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("products").upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw error;
  return path;
}

export async function getSignedImageUrl(path: string): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("products").createSignedUrl(path, 60 * 60 * 24 * 7);
  if (error) return null;
  return data.signedUrl;
}
