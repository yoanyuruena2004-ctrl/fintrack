import { supabase } from '@/lib/supabase'

const AVATAR_BUCKET = 'avatars'
const MAX_AVATAR_BYTES = 2 * 1024 * 1024 // 2 MB
const ALLOWED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp']

/**
 * Sube el avatar del usuario al bucket "avatars" de Supabase Storage.
 *
 * Convención de path: {userId}/avatar.{ext}  (un solo archivo por user;
 * `upsert: true` reemplaza el anterior).
 *
 * Retorna la URL pública con un cache-buster (?t=timestamp) para que el
 * navegador cargue la nueva imagen aunque la URL base sea idéntica.
 *
 * Las RLS policies del bucket (ver SQL del paso 3) garantizan que solo
 * el dueño de la carpeta puede escribir.
 */
export async function uploadAvatar(
  userId: string,
  file: File,
): Promise<string> {
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error(
      `La imagen pesa ${(file.size / 1024 / 1024).toFixed(1)} MB. Máximo 2 MB.`,
    )
  }
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    throw new Error('Formato no soportado. Usa PNG, JPEG o WEBP.')
  }

  const ext =
    file.type === 'image/jpeg'
      ? 'jpg'
      : file.type === 'image/png'
        ? 'png'
        : 'webp'
  const path = `${userId}/avatar.${ext}`

  const { error: upErr } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, {
      upsert: true,
      cacheControl: '3600',
      contentType: file.type,
    })

  if (upErr) throw upErr

  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path)
  return `${data.publicUrl}?t=${Date.now()}`
}

/**
 * Borra el avatar del usuario (si existe).
 * Probamos las 3 extensiones posibles porque no sabemos cuál se usó.
 */
export async function deleteAvatar(userId: string): Promise<void> {
  const paths = ['png', 'jpg', 'webp'].map((ext) => `${userId}/avatar.${ext}`)
  await supabase.storage.from(AVATAR_BUCKET).remove(paths)
}
