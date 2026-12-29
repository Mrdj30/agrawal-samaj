import { createClient } from "./client";

export const STORAGE_BUCKETS = {
  communityPhotos: "community-photos",
  galleryPhotos: "gallery-photos",
  matrimonialBiodata: "matrimonial-biodata",
} as const;

const MAX_BIODATA_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadCommunityPhoto(
  file: File,
  folder: "committee" | "events" | "hero"
): Promise<{ path: string; publicUrl: string }> {
  const supabase = createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.communityPhotos)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });

  if (error) throw error;

  const { data } = supabase.storage
    .from(STORAGE_BUCKETS.communityPhotos)
    .getPublicUrl(path);

  return { path, publicUrl: data.publicUrl };
}

export async function uploadGalleryPhoto(
  file: File,
  albumSlug: string
): Promise<{ path: string }> {
  const supabase = createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${albumSlug}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.galleryPhotos)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });

  if (error) throw error;
  return { path };
}

export async function getGalleryPhotoSignedUrl(
  path: string,
  expiresInSeconds = 3600
): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.galleryPhotos)
    .createSignedUrl(path, expiresInSeconds);

  if (error) throw error;
  return data.signedUrl;
}

/**
 * Private matrimonial biodata upload (PDF only, max 5 MB).
 * Stored at `<auth_user_id>/<timestamp>.pdf` so RLS restricts ownership.
 */
export async function uploadMatrimonialBiodata(
  file: File,
  authUserId: string
): Promise<{ path: string; sizeBytes: number }> {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Only PDF files are accepted for matrimonial biodata.");
  }
  if (file.size > MAX_BIODATA_BYTES) {
    throw new Error("Biodata PDF must be 5 MB or smaller.");
  }

  const supabase = createClient();
  const path = `${authUserId}/${Date.now()}.pdf`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.matrimonialBiodata)
    .upload(path, file, { contentType: "application/pdf", upsert: false });

  if (error) throw error;
  return { path, sizeBytes: file.size };
}

/**
 * Generates a short-lived signed URL for an approved member to view
 * a private matrimonial biodata PDF.
 */
export async function getBiodataSignedUrl(
  storagePath: string,
  expiresInSeconds = 300
): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.matrimonialBiodata)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error) throw error;
  return data.signedUrl;
}
