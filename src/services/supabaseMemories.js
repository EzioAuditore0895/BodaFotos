import { supabase, supabaseBucket } from '../supabase.js';

export const MAX_FILES = 5;
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

const allowedTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

export function validateMemoryFile(file) {
  if (!allowedTypes.has(file.type)) {
    return 'Usá imágenes JPG, PNG o WebP, o videos MP4, MOV o WebM.';
  }

  const maximum = file.type.startsWith('image/')
    ? MAX_IMAGE_BYTES
    : MAX_VIDEO_BYTES;

  if (file.size > maximum) {
    return file.type.startsWith('image/')
      ? 'Cada imagen puede pesar hasta 15 MB.'
      : 'Cada video puede pesar hasta 100 MB.';
  }

  return '';
}

function safeFileName(fileName) {
  return fileName
    .normalize('NFKD')
    .replace(/[^\w.-]/g, '_')
    .slice(-120);
}

export async function uploadMemories(files, onProgress) {
  if (!supabase) {
    throw new Error(
      'Supabase todavía no está configurado. Agregá las variables públicas en .env.local.',
    );
  }

  const uploaded = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const uniqueId = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const storagePath = `memories/${uniqueId}-${safeFileName(file.name)}`;

    onProgress(((index + 0.05) / files.length) * 100, file.name);

    const { error } = await supabase.storage
      .from(supabaseBucket)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (error) throw error;
    const { data: signedUrl, error: signedUrlError } = await supabase.storage
      .from(supabaseBucket)
      .createSignedUrl(storagePath, 60 * 60);
    if (signedUrlError) throw signedUrlError;
    uploaded.push({
      id: storagePath,
      name: file.name,
      url: signedUrl.signedUrl,
      mediaType: file.type.startsWith('video/') ? 'video' : 'image',
      createdAt: new Date().toISOString(),
    });
    onProgress(((index + 1) / files.length) * 100, file.name);
  }

  return uploaded;
}

export async function listMemories() {
  if (!supabase) {
    throw new Error(
      'Supabase todavía no está configurado. Agregá las variables públicas en .env.local.',
    );
  }

  const pageSize = 100;
  const files = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase.storage
      .from(supabaseBucket)
      .list('memories', {
        limit: pageSize,
        offset,
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (error) throw error;
    files.push(...(data || []));
    if (!data || data.length < pageSize) break;
    offset += pageSize;
  }

  return Promise.all(
    files
      .filter((file) => file.name !== '.emptyFolderPlaceholder')
      .map(async (file) => {
        const storagePath = `memories/${file.name}`;
        const { data: signedUrl, error: signedUrlError } = await supabase.storage
          .from(supabaseBucket)
          .createSignedUrl(storagePath, 60 * 60);
        if (signedUrlError) throw signedUrlError;
        const mimeType = file.metadata?.mimetype || '';
        const mediaType = mimeType.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(file.name)
          ? 'video'
          : 'image';

        return {
          id: storagePath,
          name: file.name,
          url: signedUrl.signedUrl,
          mediaType,
          createdAt: file.created_at,
        };
      }),
  );
}
