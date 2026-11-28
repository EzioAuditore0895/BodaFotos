import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@firebase/firestore/')) return 'firebase-firestore';
          if (id.includes('/node_modules/@firebase/storage/')) return 'firebase-storage';
          if (id.includes('/node_modules/@firebase/auth/')) return 'firebase-auth';
          if (id.includes('/node_modules/@firebase/app/')) return 'firebase-app';
          if (id.includes('/node_modules/@firebase/')) return 'firebase-shared';
          if (id.includes('/node_modules/firebase/')) return 'firebase-sdk';
          if (
            id.includes('/node_modules/react-dom/')
            || id.includes('/node_modules/react/')
          ) return 'react-vendor';
          if (id.includes('/node_modules/lucide-react/')) return 'icons';
          return undefined;
        },
      },
    },
  },
});
