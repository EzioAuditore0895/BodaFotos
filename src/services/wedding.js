import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  doc,
  deleteDoc,
  where,
} from 'firebase/firestore';
import {
  deleteObject,
  getMetadata,
  getDownloadURL,
  ref,
  updateMetadata,
  uploadBytesResumable,
} from 'firebase/storage';
import { db, requireFirebase, storage } from '../firebase.js';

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

function uploadFile(file, storagePath, onProgress) {
  const task = uploadBytesResumable(ref(storage, storagePath), file, {
    contentType: file.type,
    customMetadata: { status: 'pending' },
  });

  return new Promise((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        onProgress(snapshot.bytesTransferred / snapshot.totalBytes);
      },
      reject,
      () => resolve(task.snapshot),
    );
  });
}

export async function uploadMemories(files, contributor, onProgress, onFileComplete) {
  requireFirebase();

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const memoryRef = doc(collection(db, 'memories'));
    const storagePath = `uploads/${memoryRef.id}-${safeFileName(file.name)}`;

    try {
      const snapshot = await uploadFile(file, storagePath, (fraction) => {
        onProgress(((index + fraction) / files.length) * 100, file.name);
      });

      await setDoc(memoryRef, {
        contributor: contributor.trim().slice(0, 80),
        fileName: file.name.slice(0, 180),
        contentType: file.type,
        size: file.size,
        storagePath,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      onFileComplete(file);
    } catch (error) {
      try {
        await deleteObject(ref(storage, storagePath));
      } catch (cleanupError) {
        if (cleanupError.code !== 'storage/object-not-found') {
          throw new Error(
            `${error.message} Además, no se pudo limpiar el archivo incompleto: ${cleanupError.message}`,
          );
        }
      }
      throw error;
    }
  }

  onProgress(100, '');
}

export function submitRsvp(values) {
  requireFirebase();
  return addDoc(collection(db, 'rsvps'), {
    ...values,
    name: values.name.trim().slice(0, 100),
    email: values.email.trim().slice(0, 254),
    dietary: values.dietary.trim().slice(0, 500),
    createdAt: serverTimestamp(),
  });
}

function sortNewestFirst(items) {
  return items.sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() ?? 0;
    const bTime = b.createdAt?.toMillis?.() ?? 0;
    return bTime - aTime;
  });
}

export function watchApprovedMemories(onData, onError) {
  requireFirebase();
  const approvedQuery = query(
    collection(db, 'memories'),
    where('status', '==', 'approved'),
  );
  return onSnapshot(
    approvedQuery,
    (snapshot) => onData(sortNewestFirst(snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    })))),
    onError,
  );
}

export function watchAdminMemories(onData, onError) {
  requireFirebase();
  return onSnapshot(
    query(collection(db, 'memories'), orderBy('createdAt', 'desc')),
    (snapshot) => onData(snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    }))),
    onError,
  );
}

export function watchRsvps(onData, onError) {
  requireFirebase();
  return onSnapshot(
    query(collection(db, 'rsvps'), orderBy('createdAt', 'desc')),
    (snapshot) => onData(snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    }))),
    onError,
  );
}

export async function getMemoryUrl(storagePath) {
  requireFirebase();
  return getDownloadURL(ref(storage, storagePath));
}

export async function setMemoryStatus(memory, status) {
  requireFirebase();
  const fileRef = ref(storage, memory.storagePath);
  const existingMetadata = await getMetadata(fileRef);
  await updateMetadata(fileRef, {
    customMetadata: { ...existingMetadata.customMetadata, status },
  });

  try {
    await updateDoc(doc(db, 'memories', memory.id), { status });
  } catch (error) {
    try {
      await updateMetadata(fileRef, {
        customMetadata: { ...existingMetadata.customMetadata, status: memory.status },
      });
    } catch (rollbackError) {
      throw new Error(
        `${error.message} No se pudo revertir el estado del archivo: ${rollbackError.message}`,
      );
    }
    throw error;
  }
}

export async function removeMemory(memory) {
  requireFirebase();
  try {
    await deleteObject(ref(storage, memory.storagePath));
  } catch (error) {
    if (error.code !== 'storage/object-not-found') throw error;
  }
  await deleteDoc(doc(db, 'memories', memory.id));
}
