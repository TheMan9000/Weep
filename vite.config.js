import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    allowedHosts: ['weep-1gbh.onrender.com'] 
  },
  preview: {
    allowedHosts: ['weep-1gbh.onrender.com'] 
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});