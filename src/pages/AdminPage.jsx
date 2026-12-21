import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../styles/admin.css'
import defaultData from '../data/portfolioData.json'
import ImageUploadField from '../components/admin/ImageUploadField'
import {
  getDatabaseSummary,
  openDatabaseFromBytes,
  openPortfolioDatabase,
  readPortfolioFromDb,
  runReadOnlySql,
  writePortfolioToDb,
} from '../lib/sqliteDb'
import {
  DEFAULT_GITHUB_CONFIG,
  getLatestWorkflowStatus,
  publishToGitHub,
  uint8ToBase64,
  utf8ToBase64,
  verifyGitHubToken,
} from '../lib/githubPublish'

const TOKEN_STORAGE_KEY = 'portfolio_admin_gh_token'
const CONFIG_STORAGE_KEY = 'portfolio_admin_gh_config'

const TABS = [
  { id: 'home', num: '01', label: 'Home & Stats' },
  { id: 'about', num: '02', label: 'About & Hobi' },
  { id: 'skills', num: '03', label: 'Skills' },
  { id: 'projects', num: '04', label: 'Projects' },
  { id: 'contact', num: '05', label: 'Contact & Footer' },
  { id: 'sqlite', num: '06', label: 'SQLite DB & Backup' },
]

function clone(obj) {
  return JSON.parse(JSON.stringify(obj))
}

function loadSavedConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY)
    if (raw) return { ...DEFAULT_GITHUB_CONFIG, ...JSON.parse(raw) }
  } catch {
    // ignore
  }
  return { ...DEFAULT_GITHUB_CONFIG }
}

function moveItem(list, index, delta) {
  const target = index + delta
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return next
}

export default function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '')
  const [tokenInput, setTokenInput] = useState('')
  const [ghConfig, setGhConfig] = useState(loadSavedConfig)
  const [authUser, setAuthUser] = useState(null)
  const [authError, setAuthError] = useState('')
  const [verifying, setVerifying] = useState(false)

  const [localServerAvailable, setLocalServerAvailable] = useState(false)
  const [localDevBypass, setLocalDevBypass] = useState(false)

  const [db, setDb] = useState(null)
  const [dbSource, setDbSource] = useState('')
  const [draft, setDraft] = useState(() => clone(defaultData))
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(defaultData))
  const [activeTab, setActiveTab] = useState('home')

  const [pendingUploads, setPendingUploads] = useState({}) // repoPath -> { repoPath, publicUrl, base64 }
  const [previewMap, setPreviewMap] = useState({}) // publicUrl -> dataUrl

  const [publishing, setPublishing] = useState(false)
  const [deployInfo, setDeployInfo] = useState(null)
  const [toast, setToast] = useState('')

  const [sqlText, setSqlText] = useState('SELECT sort_order, slug, card_title, github_link FROM projects ORDER BY sort_order;')
  const [sqlResult, setSqlResult] = useState(null)
  const [sqlError, setSqlError] = useState('')

  const toastTimer = useRef(null)
  const pollTimer = useRef(null)
  const dbRef = useRef(null)
  const configRef = useRef(ghConfig)
  configRef.current = ghConfig

  const isDirty = useMemo(() => JSON.stringify(draft) !== savedSnapshot, [draft, savedSnapshot])
  const hasGitHubAuth = Boolean(authUser && token)
  const isUnlocked = hasGitHubAuth || (localServerAvailable && localDevBypass)

  function showToast(msg) {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3600)
  }

  useEffect(() => {
    document.title = 'Admin CMS — Portofolio SQLite'
    fetch('/__admin/ping')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.ok) setLocalServerAvailable(true)
      })
      .catch(() => {})

    return () => {
      clearTimeout(toastTimer.current)
      clearInterval(pollTimer.current)
    }
  }, [])

  const dbImportRef = useRef(null)

  // Auto-verify saved token on mount
  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_STORAGE_KEY)
    if (!saved) return
    setVerifying(true)
    verifyGitHubToken(saved, configRef.current)
      .then((info) => {
        setAuthUser(info)
        setToken(saved)
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY)
        setToken('')
        setAuthUser(null)
      })
      .finally(() => setVerifying(false))
  }, [])

  // Load SQLite portfolio.db once unlocked
  useEffect(() => {
    if (!isUnlocked || dbRef.current) return
    let active = true
    openPortfolioDatabase()
      .then(({ db: openedDb, source }) => {
        if (!active) {
          openedDb.close()
          return
        }
        dbRef.current = openedDb
        const loaded = readPortfolioFromDb(openedDb)
        setDb(openedDb)
        setDbSource(source)
        setDraft(loaded)
        setSavedSnapshot(JSON.stringify(loaded))
      })
      .catch((err) => {
        showToast('Gagal memuat SQLite: ' + err.message)
      })
    return () => {
      active = false
    }
  }, [isUnlocked])

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    setVerifying(true)
    try {
      const info = await verifyGitHubToken(tokenInput, ghConfig)
      const cleanToken = tokenInput.trim()
      localStorage.setItem(TOKEN_STORAGE_KEY, cleanToken)
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(ghConfig))
      setToken(cleanToken)
      setAuthUser(info)
      setTokenInput('')
      showToast(`Terhubung ke ${info.repoFullName}`)
    } catch (err) {
      setAuthError(err.message || 'Gagal verifikasi token GitHub')
    } finally {
      setVerifying(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken('')
    setAuthUser(null)
    setLocalDevBypass(false)
    clearInterval(pollTimer.current)
    setDeployInfo(null)
  }

  function queueUpload(item) {
    setPendingUploads((prev) => ({ ...prev, [item.repoPath]: item }))
    setPreviewMap((prev) => ({ ...prev, [item.publicUrl]: item.previewDataUrl }))
  }

  function syncDraftToSqlite(nextDraft) {
    if (!db) throw new Error('Database SQLite belum siap.')
    writePortfolioToDb(db, nextDraft)
    const dbBytes = db.export()
    return {
      dbBytes,
      dbBase64: uint8ToBase64(dbBytes),
      jsonText: JSON.stringify(nextDraft, null, 2) + '\n',
    }
  }

  async function handleSaveLocal() {
    if (!localServerAvailable) return
    setPublishing(true)
    try {
      const { dbBase64 } = syncDraftToSqlite(draft)
      const res = await fetch('/__admin/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: draft, dbBase64 }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) throw new Error(json.error || 'Gagal menyimpan lokal')
      setSavedSnapshot(JSON.stringify(draft))
      showToast('Tersimpan ke public/portfolio.db & src/data/portfolioData.json (lokal)')
    } catch (err) {
      showToast(err.message)
    } finally {
      setPublishing(false)
    }
  }

  function startWorkflowPolling(commitSha) {
    clearInterval(pollTimer.current)
    let attempts = 0
    pollTimer.current = setInterval(async () => {
      attempts += 1
      const run = await getLatestWorkflowStatus({ token, config: ghConfig, commitSha })
      if (run) {
        setDeployInfo((prev) => ({
          ...prev,
          runStatus: run.status,
          runConclusion: run.conclusion,
          runUrl: run.htmlUrl,
        }))
        if (run.status === 'completed' || attempts >= 20) {
          clearInterval(pollTimer.current)
        }
      } else if (attempts >= 20) {
        clearInterval(pollTimer.current)
      }
    }, 5000)
  }

  async function handlePublishGitHub() {
    if (!hasGitHubAuth) {
      showToast('Login dengan GitHub Token terlebih dahulu untuk publish.')
      return
    }
    setPublishing(true)
    setDeployInfo({ state: 'committing', message: 'Menulis SQLite & push commit ke GitHub...' })
    try {
      const { dbBase64, jsonText } = syncDraftToSqlite(draft)
      const files = [
        { path: 'public/portfolio.db', base64: dbBase64 },
        { path: 'src/data/portfolioData.json', base64: utf8ToBase64(jsonText) },
        ...Object.values(pendingUploads).map((u) => ({
          path: u.repoPath,
          base64: u.base64,
        })),
      ]

      const res = await publishToGitHub({
        token,
        config: ghConfig,
        files,
        message: `chore(cms): update portfolio via /admin (${new Date().toISOString().slice(0, 16)})`,
      })

      if (localServerAvailable) {
        await fetch('/__admin/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: draft, dbBase64 }),
        }).catch(() => {})
      }

      setPendingUploads({})
      setSavedSnapshot(JSON.stringify(draft))
      setDeployInfo({
        state: 'committed',
        commitSha: res.commitSha,
        commitUrl: res.commitUrl,
        runStatus: 'queued',
        runConclusion: null,
        message: 'Commit berhasil di-push! Menunggu GitHub Actions build...',
      })
      showToast('Berhasil push ke GitHub! Deploy sedang berjalan...')
      startWorkflowPolling(res.commitSha)
    } catch (err) {
      setDeployInfo({
        state: 'error',
        message: err.message || 'Gagal push ke GitHub',
      })
      showToast('Gagal publish: ' + err.message)
    } finally {
      setPublishing(false)
    }
  }

  function handleDownloadDb() {
    try {
      const { dbBytes } = syncDraftToSqlite(draft)
      const blob = new Blob([dbBytes], { type: 'application/x-sqlite3' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'portfolio.db'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      showToast(err.message)
    }
  }

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(draft, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'portfolioData.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleImportDb(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      const importedDb = await openDatabaseFromBytes(new Uint8Array(buf))
      const importedData = readPortfolioFromDb(importedDb)
      db?.close()
      dbRef.current = importedDb
      setDb(importedDb)
      setDbSource(`imported: ${file.name}`)
      setDraft(importedData)
      showToast(`Database ${file.name} berhasil dimuat! Klik Publish untuk menaikkan ke GitHub.`)
    } catch (err) {
      showToast('File SQLite tidak valid: ' + err.message)
    } finally {
      if (dbImportRef.current) dbImportRef.current.value = ''
    }
  }

  function handleRunSql(e) {
    e?.preventDefault()
    if (!db) return
    setSqlError('')
    try {
      syncDraftToSqlite(draft)
      const res = runReadOnlySql(db, sqlText)
      setSqlResult(res)
    } catch (err) {
      setSqlError(err.message)
      setSqlResult(null)
    }
  }

  const updateProfile = (key, val) =>
    setDraft((prev) => ({ ...prev, profile: { ...prev.profile, [key]: val } }))

  // --- LOGIN VIEW ---
  if (!isUnlocked) {
    return (
      <div className="adm-shell">
        <div className="adm-login-wrap">
          <div className="adm-login-card">
            <span className="adm-badge">Admin CMS · SQLite + GitHub</span>
            <h1>Masuk ke Panel Admin</h1>
            <p className="adm-muted">
              Masukkan Fine-grained GitHub Personal Access Token Anda untuk mengedit database SQLite
              dan melakukan auto-push ke <code className="adm-mono">{ghConfig.owner}/{ghConfig.repo}</code>.
            </p>

            <form className="adm-login-form" onSubmit={handleLogin}>
              <div className="adm-grid-2">
                <label className="adm-field">
                  <span>Owner Repo</span>
                  <input
                    className="adm-input adm-mono"
                    value={ghConfig.owner}
                    onChange={(e) => setGhConfig((c) => ({ ...c, owner: e.target.value.trim() }))}
                  />
                </label>
                <label className="adm-field">
                  <span>Nama Repo</span>
                  <input
                    className="adm-input adm-mono"
                    value={ghConfig.repo}
                    onChange={(e) => setGhConfig((c) => ({ ...c, repo: e.target.value.trim() }))}
                  />
                </label>
              </div>

              <label className="adm-field">
                <span>GitHub Personal Access Token (disimpan hanya di browser Anda)</span>
                <input
                  type="password"
                  className="adm-input adm-mono"
                  placeholder="github_pat_..."
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  required
                />
              </label>

              {authError && <div className="adm-error">{authError}</div>}

              <button type="submit" className="adm-btn primary" disabled={verifying}>
                {verifying ? 'Memverifikasi Token...' : 'Verifikasi & Masuk Admin'}
              </button>

              {localServerAvailable && (
                <button
                  type="button"
                  className="adm-btn"
                  onClick={() => setLocalDevBypass(true)}
                >
                  Masuk Mode Dev Lokal (Tanpa Token)
                </button>
              )}

              <Link to="/" className="adm-btn">
                ← Kembali ke Portofolio
              </Link>
            </form>

            <div className="adm-help-box">
              <strong>Cara membuat Fine-grained Token (sekali saja):</strong>
              <ol>
                <li>Buka GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens.</li>
                <li>Repository access: pilih <strong>Only select repositories</strong> → <code className="adm-mono">{ghConfig.repo}</code>.</li>
                <li>Permissions: <strong>Contents (Read and write)</strong> dan opsional <strong>Actions (Read-only)</strong>.</li>
                <li>Token tidak pernah masuk ke source code / <code className="adm-mono">.env</code>, hanya disimpan di <code className="adm-mono">localStorage</code> browser Anda.</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const dbSummary = db ? getDatabaseSummary(db) : []

  // --- MAIN ADMIN EDITOR ---
  return (
    <div className="adm-shell">
      <div className="adm-layout">
        <aside className="adm-sidebar">
          <div>
            <div className="adm-side-head">
              <span className="adm-badge">SQLite Admin CMS</span>
              <div className="adm-brand-title">{draft.profile.brandName || 'Portofolio'}</div>
              <Link to="/" className="adm-btn sm">
                ← Lihat Website
              </Link>
            </div>

            <nav className="adm-nav" aria-label="Menu Admin">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`adm-nav-btn ${activeTab === t.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  <span className="adm-nav-num">{t.num}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="adm-side-foot">
            <div className="adm-pill">
              <span className={`adm-dot ${db ? 'ok' : 'warn'}`} />
              <span>{db ? `SQLite: ${dbSource}` : 'Memuat SQLite WASM...'}</span>
            </div>
            <div className="adm-pill">
              <span className={`adm-dot ${hasGitHubAuth ? 'ok' : 'warn'}`} />
              <span>
                {hasGitHubAuth
                  ? `GitHub: ${authUser.login} (${ghConfig.repo})`
                  : 'Mode Dev Lokal (belum login GitHub)'}
              </span>
            </div>
            <button type="button" className="adm-btn sm danger" onClick={handleLogout}>
              Keluar / Ganti Token
            </button>
          </div>
        </aside>

        <main className="adm-main">
          <header className="adm-topbar">
            <div className="adm-topbar-left">
              <span className="adm-muted adm-mono">SQLITE + AUTO PUSH</span>
              <h2>{TABS.find((t) => t.id === activeTab)?.label}</h2>
            </div>

            <div className="adm-topbar-actions">
              <span className={`adm-status-tag ${isDirty ? 'dirty' : ''}`}>
                {isDirty ? '● Belum dipublish' : '✓ Tersinkron'}
              </span>

              {localServerAvailable && (
                <button
                  type="button"
                  className="adm-btn sm"
                  disabled={publishing || !db}
                  onClick={handleSaveLocal}
                >
                  Simpan Lokal
                </button>
              )}

              <button
                type="button"
                className="adm-btn primary sm"
                disabled={publishing || !db || !hasGitHubAuth}
                onClick={handlePublishGitHub}
                title={
                  hasGitHubAuth
                    ? 'Simpan SQLite & auto-push ke GitHub'
                    : 'Login dengan GitHub PAT untuk publish online'
                }
              >
                {publishing ? 'Memproses Push...' : 'Save & Publish ke GitHub'}
              </button>
            </div>
          </header>

          <div className="adm-content">
            {deployInfo && (
              <div
                className={`adm-deploy-banner ${
                  deployInfo.state === 'error' || deployInfo.runConclusion === 'failure'
                    ? 'fail'
                    : deployInfo.runConclusion === 'success'
                      ? 'done'
                      : ''
                }`}
              >
                <div>
                  <strong>
                    {deployInfo.runConclusion === 'success'
                      ? 'Live di GitHub Pages!'
                      : deployInfo.runConclusion === 'failure'
                        ? 'Deploy gagal di GitHub Actions'
                        : deployInfo.state === 'error'
                          ? 'Gagal Push'
                          : deployInfo.runStatus === 'in_progress'
                            ? 'GitHub Actions sedang build & deploy...'
                            : deployInfo.message}
                  </strong>
                  {deployInfo.commitSha && (
                    <div className="adm-muted adm-mono">
                      Commit: {deployInfo.commitSha.slice(0, 7)} · Status: {deployInfo.runStatus || 'pushed'}
                    </div>
                  )}
                </div>
                <div className="adm-row-tools">
                  {deployInfo.commitUrl && (
                    <a href={deployInfo.commitUrl} target="_blank" rel="noreferrer" className="adm-btn sm">
                      Lihat Commit
                    </a>
                  )}
                  {deployInfo.runUrl && (
                    <a href={deployInfo.runUrl} target="_blank" rel="noreferrer" className="adm-btn sm">
                      Lihat Actions
                    </a>
                  )}
                  {deployInfo.runConclusion === 'success' && (
                    <a
                      href={`https://${ghConfig.repo}`}
                      target="_blank"
                      rel="noreferrer"
                      className="adm-btn success sm"
                    >
                      Buka Website Live
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* TAB 1: HOME & STATS */}
            {activeTab === 'home' && (
              <>
                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Identitas & Hero Section</h3>
                  </div>

                  <div className="adm-grid-2">
                    <label className="adm-field">
                      <span>Judul Tab Browser</span>
                      <input
                        className="adm-input"
                        value={draft.profile.siteTitle}
                        onChange={(e) => updateProfile('siteTitle', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Nama Brand (Navbar & Footer)</span>
                      <input
                        className="adm-input"
                        value={draft.profile.brandName}
                        onChange={(e) => updateProfile('brandName', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Badge Ketersediaan</span>
                      <input
                        className="adm-input"
                        value={draft.profile.greetingBadge}
                        onChange={(e) => updateProfile('greetingBadge', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Sapaan Baris 1</span>
                      <input
                        className="adm-input"
                        value={draft.profile.headingLine1}
                        onChange={(e) => updateProfile('headingLine1', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Nama Depan / Tengah</span>
                      <input
                        className="adm-input"
                        value={draft.profile.firstName}
                        onChange={(e) => updateProfile('firstName', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Nama Belakang (Aksen Biru)</span>
                      <input
                        className="adm-input"
                        value={draft.profile.lastName}
                        onChange={(e) => updateProfile('lastName', e.target.value)}
                      />
                    </label>
                  </div>

                  <label className="adm-field">
                    <span>Rotating Roles (pisahkan dengan koma)</span>
                    <input
                      className="adm-input"
                      value={(draft.profile.roles || []).join(', ')}
                      onChange={(e) =>
                        updateProfile(
                          'roles',
                          e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        )
                      }
                    />
                  </label>

                  <label className="adm-field">
                    <span>Deskripsi Hero</span>
                    <textarea
                      className="adm-textarea"
                      value={draft.profile.heroDescription}
                      onChange={(e) => updateProfile('heroDescription', e.target.value)}
                    />
                  </label>

                  <ImageUploadField
                    label="Foto Hero"
                    value={draft.profile.heroPhoto}
                    previewSrc={previewMap[draft.profile.heroPhoto]}
                    onChange={(val) => updateProfile('heroPhoto', val)}
                    onQueueUpload={queueUpload}
                    localServerAvailable={localServerAvailable}
                    hasGitHubAuth={hasGitHubAuth}
                  />
                </section>

                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Floating Badges di Foto Hero (Maks 3)</h3>
                  </div>
                  <div className="adm-grid-3">
                    {(draft.profile.heroBadges || []).map((badge, i) => (
                      <div key={i} className="adm-nested">
                        <label className="adm-field">
                          <span>Label</span>
                          <input
                            className="adm-input"
                            value={badge.label}
                            onChange={(e) => {
                              const next = [...draft.profile.heroBadges]
                              next[i] = { ...next[i], label: e.target.value }
                              updateProfile('heroBadges', next)
                            }}
                          />
                        </label>
                        <label className="adm-field">
                          <span>FontAwesome Class</span>
                          <input
                            className="adm-input adm-mono"
                            value={badge.icon}
                            onChange={(e) => {
                              const next = [...draft.profile.heroBadges]
                              next[i] = { ...next[i], icon: e.target.value }
                              updateProfile('heroBadges', next)
                            }}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Statistik Home</h3>
                    <button
                      type="button"
                      className="adm-btn sm"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          stats: [...prev.stats, { value: 1, suffix: '+', label: 'New Stat', icon: '' }],
                        }))
                      }
                    >
                      + Tambah Stat
                    </button>
                  </div>

                  <div className="adm-grid-2">
                    {draft.stats.map((st, i) => (
                      <div key={i} className="adm-nested">
                        <div className="adm-grid-3">
                          <label className="adm-field">
                            <span>Angka</span>
                            <input
                              type="number"
                              className="adm-input"
                              value={st.value}
                              onChange={(e) => {
                                const next = [...draft.stats]
                                next[i] = { ...next[i], value: Number(e.target.value) || 0 }
                                setDraft((p) => ({ ...p, stats: next }))
                              }}
                            />
                          </label>
                          <label className="adm-field">
                            <span>Suffix</span>
                            <input
                              className="adm-input"
                              value={st.suffix}
                              onChange={(e) => {
                                const next = [...draft.stats]
                                next[i] = { ...next[i], suffix: e.target.value }
                                setDraft((p) => ({ ...p, stats: next }))
                              }}
                            />
                          </label>
                          <div className="adm-field">
                            <span>Aksi</span>
                            <button
                              type="button"
                              className="adm-btn sm danger"
                              onClick={() =>
                                setDraft((p) => ({ ...p, stats: p.stats.filter((_, idx) => idx !== i) }))
                              }
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                        <label className="adm-field">
                          <span>Label</span>
                          <input
                            className="adm-input"
                            value={st.label}
                            onChange={(e) => {
                              const next = [...draft.stats]
                              next[i] = { ...next[i], label: e.target.value }
                              setDraft((p) => ({ ...p, stats: next }))
                            }}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* TAB 2: ABOUT & HOBBIES */}
            {activeTab === 'about' && (
              <>
                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Kartu Profil & Cerita About</h3>
                  </div>

                  <ImageUploadField
                    label="Foto About Me"
                    value={draft.profile.aboutPhoto}
                    previewSrc={previewMap[draft.profile.aboutPhoto]}
                    onChange={(val) => updateProfile('aboutPhoto', val)}
                    onQueueUpload={queueUpload}
                    localServerAvailable={localServerAvailable}
                    hasGitHubAuth={hasGitHubAuth}
                  />

                  <div className="adm-grid-2">
                    <label className="adm-field">
                      <span>Nama Lengkap</span>
                      <input
                        className="adm-input"
                        value={draft.profile.fullName}
                        onChange={(e) => updateProfile('fullName', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Role Badge</span>
                      <input
                        className="adm-input"
                        value={draft.profile.aboutRole}
                        onChange={(e) => updateProfile('aboutRole', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Jurusan / Pendidikan</span>
                      <input
                        className="adm-input"
                        value={draft.profile.aboutDegree}
                        onChange={(e) => updateProfile('aboutDegree', e.target.value)}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Lokasi</span>
                      <input
                        className="adm-input"
                        value={draft.profile.aboutLocation}
                        onChange={(e) => updateProfile('aboutLocation', e.target.value)}
                      />
                    </label>
                  </div>

                  <label className="adm-field">
                    <span>Status Ketersediaan</span>
                    <input
                      className="adm-input"
                      value={draft.profile.aboutAvailability}
                      onChange={(e) => updateProfile('aboutAvailability', e.target.value)}
                    />
                  </label>

                  <label className="adm-field">
                    <span>Paragraf 1</span>
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      value={draft.profile.aboutStory1}
                      onChange={(e) => updateProfile('aboutStory1', e.target.value)}
                    />
                  </label>

                  <label className="adm-field">
                    <span>Paragraf 2</span>
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      value={draft.profile.aboutStory2}
                      onChange={(e) => updateProfile('aboutStory2', e.target.value)}
                    />
                  </label>
                </section>

                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Hobbies</h3>
                    <button
                      type="button"
                      className="adm-btn sm"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          hobbies: [
                            ...p.hobbies,
                            { title: 'Hobi Baru', desc: 'Deskripsi singkat hobi.', color: '#4a75ff' },
                          ],
                        }))
                      }
                    >
                      + Tambah Hobi
                    </button>
                  </div>

                  {draft.hobbies.map((h, i) => (
                    <div key={i} className="adm-nested">
                      <div className="adm-grid-3">
                        <label className="adm-field">
                          <span>Judul Hobi</span>
                          <input
                            className="adm-input"
                            value={h.title}
                            onChange={(e) => {
                              const next = [...draft.hobbies]
                              next[i] = { ...next[i], title: e.target.value }
                              setDraft((p) => ({ ...p, hobbies: next }))
                            }}
                          />
                        </label>
                        <label className="adm-field">
                          <span>Warna Aksen</span>
                          <input
                            type="color"
                            className="adm-input"
                            style={{ height: '38px', padding: '4px' }}
                            value={h.color}
                            onChange={(e) => {
                              const next = [...draft.hobbies]
                              next[i] = { ...next[i], color: e.target.value }
                              setDraft((p) => ({ ...p, hobbies: next }))
                            }}
                          />
                        </label>
                        <div className="adm-field">
                          <span>Aksi</span>
                          <button
                            type="button"
                            className="adm-btn sm danger"
                            onClick={() =>
                              setDraft((p) => ({ ...p, hobbies: p.hobbies.filter((_, idx) => idx !== i) }))
                            }
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                      <label className="adm-field">
                        <span>Deskripsi</span>
                        <input
                          className="adm-input"
                          value={h.desc}
                          onChange={(e) => {
                            const next = [...draft.hobbies]
                            next[i] = { ...next[i], desc: e.target.value }
                            setDraft((p) => ({ ...p, hobbies: next }))
                          }}
                        />
                      </label>
                    </div>
                  ))}
                </section>
              </>
            )}

            {/* TAB 3: SKILLS */}
            {activeTab === 'skills' && (
              <>
                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Technical Skills</h3>
                    <button
                      type="button"
                      className="adm-btn sm"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          techCategories: [...p.techCategories, { label: 'Kategori Baru', skills: [] }],
                        }))
                      }
                    >
                      + Tambah Kategori
                    </button>
                  </div>

                  {draft.techCategories.map((cat, i) => (
                    <div key={i} className="adm-nested">
                      <div className="adm-grid-2">
                        <label className="adm-field">
                          <span>Nama Kategori</span>
                          <input
                            className="adm-input"
                            value={cat.label}
                            onChange={(e) => {
                              const next = [...draft.techCategories]
                              next[i] = { ...next[i], label: e.target.value }
                              setDraft((p) => ({ ...p, techCategories: next }))
                            }}
                          />
                        </label>
                        <div className="adm-field">
                          <span>Urutan & Hapus</span>
                          <div className="adm-row-tools">
                            <button
                              type="button"
                              className="adm-btn sm"
                              onClick={() =>
                                setDraft((p) => ({ ...p, techCategories: moveItem(p.techCategories, i, -1) }))
                              }
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="adm-btn sm"
                              onClick={() =>
                                setDraft((p) => ({ ...p, techCategories: moveItem(p.techCategories, i, 1) }))
                              }
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="adm-btn sm danger"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  techCategories: p.techCategories.filter((_, idx) => idx !== i),
                                }))
                              }
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      </div>

                      <label className="adm-field">
                        <span>Daftar Skills (pisahkan dengan koma)</span>
                        <input
                          className="adm-input"
                          value={(cat.skills || []).join(', ')}
                          onChange={(e) => {
                            const next = [...draft.techCategories]
                            next[i] = {
                              ...next[i],
                              skills: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }
                            setDraft((p) => ({ ...p, techCategories: next }))
                          }}
                        />
                      </label>
                    </div>
                  ))}
                </section>

                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Soft Skills</h3>
                    <button
                      type="button"
                      className="adm-btn sm"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          softSkills: [
                            ...p.softSkills,
                            {
                              num: String(p.softSkills.length + 1).padStart(2, '0'),
                              title: 'Soft Skill Baru',
                              desc: 'Deskripsi singkat soft skill.',
                            },
                          ],
                        }))
                      }
                    >
                      + Tambah Soft Skill
                    </button>
                  </div>

                  <div className="adm-grid-2">
                    {draft.softSkills.map((s, i) => (
                      <div key={i} className="adm-nested">
                        <div className="adm-grid-3">
                          <label className="adm-field">
                            <span>Nomor</span>
                            <input
                              className="adm-input adm-mono"
                              value={s.num}
                              onChange={(e) => {
                                const next = [...draft.softSkills]
                                next[i] = { ...next[i], num: e.target.value }
                                setDraft((p) => ({ ...p, softSkills: next }))
                              }}
                            />
                          </label>
                          <label className="adm-field">
                            <span>Judul</span>
                            <input
                              className="adm-input"
                              value={s.title}
                              onChange={(e) => {
                                const next = [...draft.softSkills]
                                next[i] = { ...next[i], title: e.target.value }
                                setDraft((p) => ({ ...p, softSkills: next }))
                              }}
                            />
                          </label>
                          <div className="adm-field">
                            <span>Aksi</span>
                            <button
                              type="button"
                              className="adm-btn sm danger"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  softSkills: p.softSkills.filter((_, idx) => idx !== i),
                                }))
                              }
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                        <label className="adm-field">
                          <span>Deskripsi</span>
                          <textarea
                            className="adm-textarea"
                            rows={2}
                            value={s.desc}
                            onChange={(e) => {
                              const next = [...draft.softSkills]
                              next[i] = { ...next[i], desc: e.target.value }
                              setDraft((p) => ({ ...p, softSkills: next }))
                            }}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* TAB 4: PROJECTS */}
            {activeTab === 'projects' && (
              <>
                <div className="adm-card">
                  <div className="adm-card-head">
                    <h3>Daftar Projects ({draft.projects.length})</h3>
                    <button
                      type="button"
                      className="adm-btn primary sm"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          projects: [
                            {
                              slug: `project-${Date.now().toString(36)}`,
                              category: 'project',
                              cardTitle: 'New Project',
                              title: 'New Project',
                              description: 'Deskripsi singkat untuk kartu project.',
                              detailLead: '',
                              image: '',
                              detailImage: '',
                              githubLink: '',
                              demoLink: '',
                              overview: '',
                              challenges: '',
                            },
                            ...p.projects,
                          ],
                        }))
                      }
                    >
                      + Tambah Project Baru
                    </button>
                  </div>
                  <p className="adm-muted">
                    Setiap perubahan akan ditulis ke tabel <code className="adm-mono">projects</code> di{' '}
                    <code className="adm-mono">portfolio.db</code>. Upload gambar otomatis masuk ke{' '}
                    <code className="adm-mono">public/uploads/</code> saat Anda klik Save & Publish.
                  </p>
                </div>

                {draft.projects.map((proj, i) => (
                  <section key={proj.slug + '-' + i} className="adm-card">
                    <div className="adm-card-head">
                      <h3>
                        #{i + 1} · [{proj.category === 'internship' ? 'Internship' : 'Project'}] ·{' '}
                        {proj.cardTitle || proj.title || 'Item Tanpa Judul'}
                      </h3>
                      <div className="adm-row-tools">
                        <button
                          type="button"
                          className="adm-btn sm"
                          onClick={() =>
                            setDraft((p) => ({ ...p, projects: moveItem(p.projects, i, -1) }))
                          }
                        >
                          ↑ Naik
                        </button>
                        <button
                          type="button"
                          className="adm-btn sm"
                          onClick={() =>
                            setDraft((p) => ({ ...p, projects: moveItem(p.projects, i, 1) }))
                          }
                        >
                          ↓ Turun
                        </button>
                        <button
                          type="button"
                          className="adm-btn sm danger"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              projects: p.projects.filter((_, idx) => idx !== i),
                            }))
                          }
                        >
                          Hapus
                        </button>
                      </div>
                    </div>

                    <div className="adm-grid-3">
                      <label className="adm-field">
                        <span>Kategori</span>
                        <select
                          className="adm-input"
                          value={proj.category === 'internship' ? 'internship' : 'project'}
                          onChange={(e) => {
                            const next = [...draft.projects]
                            next[i] = { ...next[i], category: e.target.value }
                            setDraft((p) => ({ ...p, projects: next }))
                          }}
                        >
                          <option value="project">Project</option>
                          <option value="internship">Internship</option>
                        </select>
                      </label>
                      <label className="adm-field">
                        <span>Slug URL (/portfolio/slug)</span>
                        <input
                          className="adm-input adm-mono"
                          value={proj.slug}
                          onChange={(e) => {
                            const next = [...draft.projects]
                            next[i] = { ...next[i], slug: e.target.value }
                            setDraft((p) => ({ ...p, projects: next }))
                          }}
                        />
                      </label>
                      <label className="adm-field">
                        <span>Judul di Kartu Grid</span>
                        <input
                          className="adm-input"
                          value={proj.cardTitle ?? proj.title}
                          onChange={(e) => {
                            const next = [...draft.projects]
                            next[i] = { ...next[i], cardTitle: e.target.value }
                            setDraft((p) => ({ ...p, projects: next }))
                          }}
                        />
                      </label>
                    </div>

                    <label className="adm-field">
                      <span>Judul di Halaman Detail</span>
                      <input
                        className="adm-input"
                        value={proj.title}
                        onChange={(e) => {
                          const next = [...draft.projects]
                          next[i] = { ...next[i], title: e.target.value }
                          setDraft((p) => ({ ...p, projects: next }))
                        }}
                      />
                    </label>

                    <div className="adm-grid-2">
                      <ImageUploadField
                        label="Gambar Kartu (Projects Grid)"
                        value={proj.image}
                        previewSrc={previewMap[proj.image]}
                        onChange={(val) => {
                          const next = [...draft.projects]
                          next[i] = { ...next[i], image: val }
                          setDraft((p) => ({ ...p, projects: next }))
                        }}
                        onQueueUpload={queueUpload}
                        localServerAvailable={localServerAvailable}
                        hasGitHubAuth={hasGitHubAuth}
                      />

                      <ImageUploadField
                        label="Gambar Hero Detail"
                        value={proj.detailImage}
                        previewSrc={previewMap[proj.detailImage]}
                        onChange={(val) => {
                          const next = [...draft.projects]
                          next[i] = { ...next[i], detailImage: val }
                          setDraft((p) => ({ ...p, projects: next }))
                        }}
                        onQueueUpload={queueUpload}
                        localServerAvailable={localServerAvailable}
                        hasGitHubAuth={hasGitHubAuth}
                      />
                    </div>

                    <label className="adm-field">
                      <span>Deskripsi Kartu (Projects Page)</span>
                      <textarea
                        className="adm-textarea"
                        rows={2}
                        value={proj.description}
                        onChange={(e) => {
                          const next = [...draft.projects]
                          next[i] = { ...next[i], description: e.target.value }
                          setDraft((p) => ({ ...p, projects: next }))
                        }}
                      />
                    </label>

                    <label className="adm-field">
                      <span>Project Overview (Detail Page)</span>
                      <textarea
                        className="adm-textarea"
                        rows={3}
                        value={proj.overview}
                        onChange={(e) => {
                          const next = [...draft.projects]
                          next[i] = { ...next[i], overview: e.target.value }
                          setDraft((p) => ({ ...p, projects: next }))
                        }}
                      />
                    </label>

                    <label className="adm-field">
                      <span>Challenges (Detail Page)</span>
                      <textarea
                        className="adm-textarea"
                        rows={3}
                        value={proj.challenges}
                        onChange={(e) => {
                          const next = [...draft.projects]
                          next[i] = { ...next[i], challenges: e.target.value }
                          setDraft((p) => ({ ...p, projects: next }))
                        }}
                      />
                    </label>

                    <div className="adm-grid-2">
                      <label className="adm-field">
                        <span>Link GitHub (opsional)</span>
                        <input
                          type="url"
                          className="adm-input adm-mono"
                          placeholder="https://github.com/..."
                          value={proj.githubLink}
                          onChange={(e) => {
                            const next = [...draft.projects]
                            next[i] = { ...next[i], githubLink: e.target.value }
                            setDraft((p) => ({ ...p, projects: next }))
                          }}
                        />
                      </label>
                      <label className="adm-field">
                        <span>Link Live Demo (opsional, mis. /demos/library/)</span>
                        <input
                          type="text"
                          className="adm-input adm-mono"
                          placeholder="/demos/nama-project/ atau https://..."
                          value={proj.demoLink || ''}
                          onChange={(e) => {
                            const next = [...draft.projects]
                            next[i] = { ...next[i], demoLink: e.target.value }
                            setDraft((p) => ({ ...p, projects: next }))
                          }}
                        />
                      </label>
                    </div>
                  </section>
                ))}
              </>
            )}

            {/* TAB 5: CONTACT & FOOTER */}
            {activeTab === 'contact' && (
              <section className="adm-card">
                <div className="adm-card-head">
                  <h3>Kontak, Sosial Media & Footer</h3>
                </div>

                <div className="adm-grid-2">
                  <label className="adm-field">
                    <span>Email</span>
                    <input
                      type="email"
                      className="adm-input"
                      value={draft.profile.email}
                      onChange={(e) => updateProfile('email', e.target.value)}
                    />
                  </label>
                  <label className="adm-field">
                    <span>Lokasi</span>
                    <input
                      className="adm-input"
                      value={draft.profile.location}
                      onChange={(e) => updateProfile('location', e.target.value)}
                    />
                  </label>
                  <label className="adm-field">
                    <span>Nomor Telepon (Tampilan)</span>
                    <input
                      className="adm-input"
                      value={draft.profile.phone}
                      onChange={(e) => updateProfile('phone', e.target.value)}
                    />
                  </label>
                  <label className="adm-field">
                    <span>Nomor Telepon (tel: link)</span>
                    <input
                      className="adm-input adm-mono"
                      value={draft.profile.phoneHref}
                      onChange={(e) => updateProfile('phoneHref', e.target.value)}
                    />
                  </label>
                  <label className="adm-field">
                    <span>URL GitHub</span>
                    <input
                      type="url"
                      className="adm-input adm-mono"
                      value={draft.profile.githubUrl}
                      onChange={(e) => updateProfile('githubUrl', e.target.value)}
                    />
                  </label>
                  <label className="adm-field">
                    <span>URL LinkedIn</span>
                    <input
                      type="url"
                      className="adm-input adm-mono"
                      value={draft.profile.linkedinUrl}
                      onChange={(e) => updateProfile('linkedinUrl', e.target.value)}
                    />
                  </label>
                </div>

                <label className="adm-field">
                  <span>Teks Footer About</span>
                  <textarea
                    className="adm-textarea"
                    rows={3}
                    value={draft.profile.footerAbout}
                    onChange={(e) => updateProfile('footerAbout', e.target.value)}
                  />
                </label>
              </section>
            )}

            {/* TAB 6: SQLITE EXPLORER & BACKUP */}
            {activeTab === 'sqlite' && (
              <>
                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>Status Tabel SQLite (portfolio.db)</h3>
                    <div className="adm-row-tools">
                      <button type="button" className="adm-btn sm" onClick={handleDownloadDb}>
                        Download .db
                      </button>
                      <button
                        type="button"
                        className="adm-btn sm"
                        onClick={() => dbImportRef.current?.click()}
                      >
                        Import .db
                      </button>
                      <button type="button" className="adm-btn sm" onClick={handleDownloadJson}>
                        Export JSON
                      </button>
                      <input
                        ref={dbImportRef}
                        type="file"
                        accept=".db,.sqlite,.sqlite3"
                        style={{ display: 'none' }}
                        onChange={handleImportDb}
                      />
                    </div>
                  </div>

                  <div className="adm-grid-3">
                    {dbSummary.map((t) => (
                      <div key={t.table} className="adm-nested">
                        <span className="adm-muted adm-mono">{t.table}</span>
                        <strong style={{ fontSize: '1.25rem' }}>{t.count} baris</strong>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="adm-card">
                  <div className="adm-card-head">
                    <h3>SQLite Query Explorer (Read-Only SELECT / PRAGMA)</h3>
                  </div>

                  <form className="adm-login-form" style={{ marginTop: 0 }} onSubmit={handleRunSql}>
                    <textarea
                      className="adm-textarea adm-mono"
                      rows={3}
                      value={sqlText}
                      onChange={(e) => setSqlText(e.target.value)}
                    />
                    <div className="adm-row-tools" style={{ flexWrap: 'wrap' }}>
                      <button type="submit" className="adm-btn primary sm">
                        Jalankan Query
                      </button>
                      <button
                        type="button"
                        className="adm-btn sm"
                        onClick={() =>
                          setSqlText('SELECT * FROM profile;')
                        }
                      >
                        Cek Profile
                      </button>
                      <button
                        type="button"
                        className="adm-btn sm"
                        onClick={() =>
                          setSqlText('SELECT sort_order, label, skills_json FROM skill_categories ORDER BY sort_order;')
                        }
                      >
                        Cek Skills
                      </button>
                      <button
                        type="button"
                        className="adm-btn sm"
                        onClick={() => setSqlText("SELECT name FROM sqlite_master WHERE type='table';")}
                      >
                        Daftar Tabel
                      </button>
                    </div>
                  </form>

                  {sqlError && <div className="adm-error">{sqlError}</div>}

                  {sqlResult && (
                    <div className="adm-table-wrap">
                      <table className="adm-table adm-mono">
                        <thead>
                          <tr>
                            {sqlResult.columns.map((c) => (
                              <th key={c}>{c}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sqlResult.rows.length === 0 ? (
                            <tr>
                              <td colSpan={Math.max(1, sqlResult.columns.length)}>0 rows</td>
                            </tr>
                          ) : (
                            sqlResult.rows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td key={ci}>{String(cell ?? '')}</td>
                                ))}
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </main>
      </div>

      {toast && <div className="adm-toast">{toast}</div>}
    </div>
  )
}
