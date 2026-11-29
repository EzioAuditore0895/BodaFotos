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

export async function uploadMemories(files, contributor, onProgress) {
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
    const storagePath = `memories/pending/${uniqueId}--${safeFileName(file.name)}`;

    onProgress(((index + 0.05) / files.length) * 100, file.name);

    const { error } = await supabase.storage
      .from(supabaseBucket)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        metadata: {
          contributor: contributor.trim().slice(0, 80),
        },
        upsert: false,
      });

    if (error) throw error;
    uploaded.push({
      id: storagePath,
      name: file.name,
      contributor: contributor.trim().slice(0, 80),
      mediaType: file.type.startsWith('video/') ? 'video' : 'image',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    onProgress(((index + 1) / files.length) * 100, file.name);
  }

  return uploaded;
}

async function listStorageFolder(folder) {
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
      .list(folder, {
        limit: pageSize,
        offset,
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (error) throw error;
    files.push(...(data || []));
    if (!data || data.length < pageSize) break;
    offset += pageSize;
  }

  return files.filter((file) => file.name !== '.emptyFolderPlaceholder'
    && file.id
    && file.metadata);
}

async function toMemory(file, folder, status) {
  const storagePath = `${folder}/${file.name}`;
  const { data: signedUrl, error: signedUrlError } = await supabase.storage
    .from(supabaseBucket)
    .createSignedUrl(storagePath, 60 * 60);
  if (signedUrlError) throw signedUrlError;

  const mimeType = file.metadata?.mimetype || '';
  return {
    id: storagePath,
    name: file.name,
    storagePath,
    contributor: file.metadata?.contributor || '',
    status,
    url: signedUrl.signedUrl,
    mediaType: mimeType.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(file.name)
      ? 'video'
      : 'image',
    createdAt: file.created_at,
  };
}

export async function listMemories() {
  const [legacyFiles, approvedFiles] = await Promise.all([
    listStorageFolder('memories'),
    listStorageFolder('memories/approved'),
  ]);
  const [legacy, approved] = await Promise.all([
    Promise.all(legacyFiles.map((file) => toMemory(file, 'memories', 'approved'))),
    Promise.all(approvedFiles.map((file) => toMemory(file, 'memories/approved', 'approved'))),
  ]);

  return [...legacy, ...approved]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function listAdminMemories() {
  const statuses = ['pending', 'approved', 'rejected'];
  const [legacyFiles, ...statusFiles] = await Promise.all([
    listStorageFolder('memories'),
    ...statuses.map((status) => listStorageFolder(`memories/${status}`)),
  ]);

  const groups = [
    ...legacyFiles.map((file) => ({ file, folder: 'memories', status: 'approved' })),
    ...statusFiles.flatMap((files, index) => files.map((file) => ({
      file,
      folder: `memories/${statuses[index]}`,
      status: statuses[index],
    }))),
  ];

  const memories = await Promise.all(
    groups.map(({ file, folder, status }) => toMemory(file, folder, status)),
  );
  return memories.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getMemoryDownloadUrl(memory) {
  if (!supabase) throw new Error('Supabase todavía no está configurado.');
  const fileName = memory.name.includes('--')
    ? memory.name.slice(memory.name.indexOf('--') + 2)
    : memory.name;
  const { data, error } = await supabase.storage
    .from(supabaseBucket)
    .createSignedUrl(memory.storagePath, 60, {
      download: fileName || true,
    });
  if (error) throw error;
  return data.signedUrl;
}

export async function moveMemory(memory, status) {
  if (!supabase) throw new Error('Supabase todavía no está configurado.');
  if (!['approved', 'rejected'].includes(status)) {
    throw new Error('Estado de publicación no válido.');
  }

  const fileName = memory.storagePath.split('/').pop();
  const destination = `memories/${status}/${fileName}`;
  if (destination === memory.storagePath) return;

  const { error } = await supabase.storage
    .from(supabaseBucket)
    .move(memory.storagePath, destination);
  if (error) throw error;
}

export async function deleteMemory(memory) {
  if (!supabase) throw new Error('Supabase todavía no está configurado.');
  const { error } = await supabase.storage
    .from(supabaseBucket)
    .remove([memory.storagePath]);
  if (error) throw error;
}

export async function isGalleryAdmin(userId) {
  if (!supabase) throw new Error('Supabase todavía no está configurado.');
  const { data, error } = await supabase
    .from('gallery_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
