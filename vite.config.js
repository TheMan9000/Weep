import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    allowedHosts: ['weep-1gbh.onrender.com' , 'weep.lt' , 'www.weep.lt'] 
  },
  preview: {
    allowedHosts: ['weep-1gbh.onrender.com' , 'weep.lt' , 'www.weep.lt'] 
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});