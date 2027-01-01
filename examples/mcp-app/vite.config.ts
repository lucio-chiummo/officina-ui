import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The host gets the app as one HTML document and blocks every other request.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
