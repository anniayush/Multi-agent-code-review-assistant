import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Bind only IPv4 and use a dedicated port. Another project is bound to
  // ::1, which `localhost` may resolve to before 127.0.0.1 in the browser.
  server: { host: '127.0.0.1', port: 5187, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8000', '/health': 'http://127.0.0.1:8000', '/auth': 'http://127.0.0.1:8001' } },
});
