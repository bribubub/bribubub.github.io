import { fileURLToPath, URL } from 'node:url'
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const JSON_FILE = path.join(ROOT, 'src', 'data', 'portfolioData.json')
const DB_FILE = path.join(ROOT, 'public', 'portfolio.db')
const UPLOAD_DIR = path.join(ROOT, 'public', 'uploads')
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
      if (path.resolve(file) === path.resolve(JSON_FILE) && Date.now() - lastAdminSaveAt < 1500) {
        return []
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/__admin/')) return next()

        if (req.url === '/__admin/ping' && req.method === 'GET') {
          return sendJson(res, 200, { ok: true, mode: 'local-file' })
        }

        if (req.url === '/__admin/save' && req.method === 'POST') {
          try {
            const raw = await readBody(req, 10 * 1024 * 1024)
            const { data, dbBase64 } = JSON.parse(raw)
            if (!data || typeof data !== 'object' || !data.profile) {
              return sendJson(res, 400, { ok: false, error: 'Format data tidak valid' })
            }
            lastAdminSaveAt = Date.now()
            fs.writeFileSync(JSON_FILE, JSON.stringify(data, null, 2) + '\n', 'utf8')
            if (typeof dbBase64 === 'string' && dbBase64.length > 0) {
              fs.writeFileSync(DB_FILE, Buffer.from(dbBase64, 'base64'))
            }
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
            const base =
              path
                .basename(filename, ext)
                .toLowerCase()
                .replace(/[^a-z0-9-_]+/g, '-')
                .replace(/^-+|-+$/g, '')
                .slice(0, 48) || 'image'
            const finalName = `${base}-${Date.now().toString(36)}${ext}`
            fs.mkdirSync(UPLOAD_DIR, { recursive: true })
            fs.writeFileSync(path.join(UPLOAD_DIR, finalName), Buffer.from(match[2], 'base64'))
            return sendJson(res, 200, { ok: true, url: `/uploads/${finalName}` })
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
  plugins: [react(), portfolioAdminPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
