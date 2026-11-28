import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../firebase.js';
import { getMemoryUrl, watchApprovedMemories } from '../services/wedding.js';

export default function useApprovedMemories() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    let active = true;

    const unsubscribe = watchApprovedMemories(
      async (memories) => {
        setIsLoading(true);
        try {
          const withUrls = await Promise.all(
            memories.map(async (memory) => ({
              ...memory,
              url: await getMemoryUrl(memory.storagePath),
            })),
          );
          if (active) {
            setItems(withUrls);
            setError('');
            setIsLoading(false);
          }
        } catch (loadError) {
          if (active) {
            setError(loadError.message);
            setIsLoading(false);
          }
        }
      },
      (snapshotError) => {
        if (active) {
          setError(snapshotError.message);
          setIsLoading(false);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { items, isLoading, error };
}
