import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DATA_FILE = path.join(ROOT, 'src', 'data.json')
const IMG_DIR = path.join(ROOT, 'public', 'images')
const ALLOWED_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'])

function readBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > maxBytes) {
        reject(new Error('Payload terlalu besar'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}

function portfolioAdminPlugin() {
  let lastAdminSaveAt = 0
  return {
    name: 'portfolio-admin-dev-api',
    handleHotUpdate({ file }) {
      if (path.resolve(file) === path.resolve(DATA_FILE) && Date.now() - lastAdminSaveAt < 1500) {
        return []
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/__admin/')) return next()

        if (req.url === '/__admin/ping' && req.method === 'GET') {
          return sendJson(res, 200, { ok: true, mode: 'file' })
        }

        if (req.url === '/__admin/save' && req.method === 'POST') {
          try {
            const raw = await readBody(req, 2 * 1024 * 1024)
            const parsed = JSON.parse(raw)
            if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
              return sendJson(res, 400, { ok: false, error: 'Format data tidak valid' })
            }
            lastAdminSaveAt = Date.now()
            fs.writeFileSync(DATA_FILE, JSON.stringify(parsed, null, 2) + '\n', 'utf8')
            return sendJson(res, 200, { ok: true })
          } catch (err) {
            return sendJson(res, 500, { ok: false, error: err.message })
          }
        }

        if (req.url === '/__admin/upload' && req.method === 'POST') {
          try {
            const raw = await readBody(req, 12 * 1024 * 1024)
            const { filename, dataUrl } = JSON.parse(raw)
            if (!filename || typeof dataUrl !== 'string') {
              return sendJson(res, 400, { ok: false, error: 'Data gambar tidak lengkap' })
            }
            const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/)
            if (!match) {
              return sendJson(res, 400, { ok: false, error: 'Format gambar tidak valid' })
            }
            const ext = path.extname(filename).toLowerCase() || '.png'
            if (!ALLOWED_EXT.has(ext)) {
              return sendJson(res, 400, { ok: false, error: 'Ekstensi file tidak didukung' })
            }
            const base = path
              .basename(filename, ext)
              .toLowerCase()
              .replace(/[^a-z0-9-_]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 48) || 'image'
            const finalName = `${base}-${Date.now().toString(36)}${ext}`
            fs.mkdirSync(IMG_DIR, { recursive: true })
            fs.writeFileSync(path.join(IMG_DIR, finalName), Buffer.from(match[2], 'base64'))
            return sendJson(res, 200, { ok: true, url: `/images/${finalName}` })
          } catch (err) {
            return sendJson(res, 500, { ok: false, error: err.message })
          }
        }

        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    portfolioAdminPlugin(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
