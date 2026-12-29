import { getSupabaseClient } from "./supabase";

export const STORAGE_BUCKETS = {
  communityPhotos: "community-photos",
  galleryPhotos: "gallery-photos",
  matrimonialBiodata: "matrimonial-biodata",
} as const;

export function getCommunityPhotoUrl(path: string): string {
  const supabase = getSupabaseClient();
  const { data } = supabase.storage
    .from(STORAGE_BUCKETS.communityPhotos)
    .getPublicUrl(path);
  return data.publicUrl;
}

export async function getGalleryPhotoSignedUrl(
  path: string,
  expiresInSeconds = 3600
): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.galleryPhotos)
    .createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

export async function getBiodataSignedUrl(
  storagePath: string,
  expiresInSeconds = 300
): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.matrimonialBiodata)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}
