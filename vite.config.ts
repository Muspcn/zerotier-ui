import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_ZT_API_TARGET || 'http://127.0.0.1:9993'
  const token = env.VITE_ZT_TOKEN || ''

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/zt-api': {
          target,
          changeOrigin: true,
          rewrite: (path: string) => path.replace(/^\/zt-api/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (token) proxyReq.setHeader('X-ZT1-Auth', token)
            })
          }
        },
        '/ui-api': {
          target: 'http://127.0.0.1:3444',
          changeOrigin: true,
          rewrite: (path: string) => path.replace(/^\/ui-api/, '')
        }
      }
    }
  }
})
