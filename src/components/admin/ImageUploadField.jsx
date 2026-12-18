import React, { useRef, useState } from 'react'

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'))
    reader.readAsDataURL(file)
  })
}

function compressRasterImage(file, maxWidth = 1400, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objUrl)
      const scale = Math.min(1, maxWidth / img.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
      resolve({
        dataUrl: canvas.toDataURL(mime, quality),
        ext: mime === 'image/png' ? '.png' : '.jpg',
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(objUrl)
      reject(new Error('Gagal memproses file gambar'))
    }
    img.src = objUrl
  })
}

function sanitizeBaseName(filename) {
  const withoutExt = filename.replace(/\.[^.]+$/, '')
  return (
    withoutExt
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'image'
  )
}

export default function ImageUploadField({
  label,
  value,
  previewSrc,
  onChange,
  onQueueUpload,
  localServerAvailable,
  hasGitHubAuth,
}) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [statusNote, setStatusNote] = useState('')

  async function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      setStatusNote('Pilih file gambar yang valid (JPG, PNG, WebP, SVG).')
      return
    }
    setBusy(true)
    setStatusNote('Memproses gambar...')
    try {
      let dataUrl
      let ext = '.' + (file.name.split('.').pop() || 'jpg').toLowerCase()
      if (file.type === 'image/svg+xml') {
        dataUrl = await readFileAsDataUrl(file)
        ext = '.svg'
      } else {
        const compressed = await compressRasterImage(file)
        dataUrl = compressed.dataUrl
        ext = compressed.ext
      }

      const finalName = `${sanitizeBaseName(file.name)}-${Date.now().toString(36)}${ext}`

      if (localServerAvailable && !hasGitHubAuth) {
        const res = await fetch('/__admin/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: finalName, dataUrl }),
        })
        const json = await res.json()
        if (!res.ok || !json.ok) throw new Error(json.error || 'Upload lokal gagal')
        onChange(json.url)
        setStatusNote(`Tersimpan ke public${json.url}`)
      } else {
        const publicUrl = `/uploads/${finalName}`
        const base64 = dataUrl.split(',')[1] || ''
        onQueueUpload({
          repoPath: `public/uploads/${finalName}`,
          publicUrl,
          base64,
          previewDataUrl: dataUrl,
        })
        onChange(publicUrl)
        setStatusNote(`Siap di-push ke public${publicUrl} saat Save & Publish`)
      }
    } catch (err) {
      setStatusNote(err.message || 'Gagal memproses gambar')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="adm-field">
      <span>{label}</span>
      <div className="adm-img-box">
        <div
          className="adm-img-preview"
          title="Klik untuk upload gambar"
          onClick={() => inputRef.current?.click()}
        >
          {previewSrc || value ? (
            <img src={previewSrc || value} alt={label} />
          ) : (
            <span className="adm-muted">Belum ada gambar</span>
          )}
        </div>

        <div className="adm-img-controls">
          <div className="adm-row-tools">
            <button
              type="button"
              className="adm-btn sm"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              {busy ? 'Memproses...' : 'Upload Gambar'}
            </button>
            {value && (
              <button type="button" className="adm-btn sm danger" onClick={() => onChange('')}>
                Hapus
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <input
            type="text"
            className="adm-input adm-mono"
            value={value || ''}
            placeholder="/nama-gambar.jpg atau https://..."
            onChange={(e) => onChange(e.target.value)}
          />

          {statusNote && <span className="adm-muted">{statusNote}</span>}
        </div>
      </div>
    </div>
  )
}
