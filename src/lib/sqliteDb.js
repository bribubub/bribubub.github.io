import initSqlJs from 'sql.js'
import defaultData from '../data/portfolioData.json'

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  site_title TEXT NOT NULL,
  brand_name TEXT NOT NULL,
  greeting_badge TEXT NOT NULL,
  heading_line1 TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  roles_json TEXT NOT NULL,
  hero_description TEXT NOT NULL,
  hero_photo TEXT NOT NULL,
  hero_badges_json TEXT NOT NULL,
  about_photo TEXT NOT NULL,
  full_name TEXT NOT NULL,
  about_role TEXT NOT NULL,
  about_degree TEXT NOT NULL,
  about_location TEXT NOT NULL,
  about_availability TEXT NOT NULL,
  about_story1 TEXT NOT NULL,
  about_story2 TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_href TEXT NOT NULL,
  location TEXT NOT NULL,
  github_url TEXT NOT NULL,
  linkedin_url TEXT NOT NULL,
  footer_about TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL,
  value INTEGER NOT NULL,
  suffix TEXT NOT NULL,
  label TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS hobbies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skill_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL,
  label TEXT NOT NULL,
  skills_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS soft_skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL,
  num TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'project',
  card_title TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  detail_lead TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  detail_image TEXT NOT NULL,
  github_link TEXT NOT NULL DEFAULT '',
  demo_link TEXT NOT NULL DEFAULT '',
  overview TEXT NOT NULL DEFAULT '',
  challenges TEXT NOT NULL DEFAULT ''
);
`

let sqlModulePromise = null

export async function getSqlModule() {
  if (!sqlModulePromise) {
    const init = typeof initSqlJs === 'function' ? initSqlJs : initSqlJs.default
    sqlModulePromise = init({
      locateFile: (file) => `/${file}`,
    })
  }
  return sqlModulePromise
}

function queryRows(db, sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function ensureSchema(db) {
  db.run(SCHEMA_SQL)
  const cols = queryRows(db, 'PRAGMA table_info(projects);').map((c) => c.name)
  if (!cols.includes('demo_link')) {
    db.run("ALTER TABLE projects ADD COLUMN demo_link TEXT NOT NULL DEFAULT '';")
  }
  if (!cols.includes('category')) {
    db.run("ALTER TABLE projects ADD COLUMN category TEXT NOT NULL DEFAULT 'project';")
  }
}

export function writePortfolioToDb(db, data) {
  ensureSchema(db)
  const p = { ...defaultData.profile, ...(data.profile || {}) }

  db.run('BEGIN TRANSACTION;')
  try {
    db.run('DELETE FROM profile;')
    db.run(
      `INSERT INTO profile (
        id, site_title, brand_name, greeting_badge, heading_line1, first_name, last_name,
        roles_json, hero_description, hero_photo, hero_badges_json, about_photo, full_name,
        about_role, about_degree, about_location, about_availability, about_story1, about_story2,
        email, phone, phone_href, location, github_url, linkedin_url, footer_about
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        1,
        p.siteTitle ?? '',
        p.brandName ?? '',
        p.greetingBadge ?? '',
        p.headingLine1 ?? '',
        p.firstName ?? '',
        p.lastName ?? '',
        JSON.stringify(Array.isArray(p.roles) ? p.roles : []),
        p.heroDescription ?? '',
        p.heroPhoto ?? '',
        JSON.stringify(Array.isArray(p.heroBadges) ? p.heroBadges : []),
        p.aboutPhoto ?? '',
        p.fullName ?? '',
        p.aboutRole ?? '',
        p.aboutDegree ?? '',
        p.aboutLocation ?? '',
        p.aboutAvailability ?? '',
        p.aboutStory1 ?? '',
        p.aboutStory2 ?? '',
        p.email ?? '',
        p.phone ?? '',
        p.phoneHref ?? '',
        p.location ?? '',
        p.githubUrl ?? '',
        p.linkedinUrl ?? '',
        p.footerAbout ?? '',
      ],
    )

    db.run('DELETE FROM stats;')
    ;(data.stats || []).forEach((s, idx) => {
      db.run(
        'INSERT INTO stats (sort_order, value, suffix, label, icon) VALUES (?, ?, ?, ?, ?);',
        [idx, Number(s.value) || 0, s.suffix ?? '', s.label ?? '', s.icon ?? ''],
      )
    })

    db.run('DELETE FROM hobbies;')
    ;(data.hobbies || []).forEach((h, idx) => {
      db.run(
        'INSERT INTO hobbies (sort_order, title, description, color) VALUES (?, ?, ?, ?);',
        [idx, h.title ?? '', h.desc ?? '', h.color ?? '#4a75ff'],
      )
    })

    db.run('DELETE FROM skill_categories;')
    ;(data.techCategories || []).forEach((cat, idx) => {
      db.run(
        'INSERT INTO skill_categories (sort_order, label, skills_json) VALUES (?, ?, ?);',
        [idx, cat.label ?? '', JSON.stringify(Array.isArray(cat.skills) ? cat.skills : [])],
      )
    })

    db.run('DELETE FROM soft_skills;')
    ;(data.softSkills || []).forEach((ss, idx) => {
      db.run(
        'INSERT INTO soft_skills (sort_order, num, title, description) VALUES (?, ?, ?, ?);',
        [idx, ss.num ?? String(idx + 1).padStart(2, '0'), ss.title ?? '', ss.desc ?? ''],
      )
    })

    db.run('DELETE FROM projects;')
    ;(data.projects || []).forEach((proj, idx) => {
      const fallbackSlug = `project-${idx + 1}`
      db.run(
        `INSERT INTO projects (
          sort_order, slug, category, card_title, title, description, detail_lead,
          image, detail_image, github_link, demo_link, overview, challenges
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          idx,
          (proj.slug || fallbackSlug).trim(),
          proj.category === 'internship' ? 'internship' : 'project',
          proj.cardTitle ?? proj.title ?? '',
          proj.title ?? proj.cardTitle ?? '',
          proj.description ?? '',
          proj.detailLead ?? '',
          proj.image ?? '',
          proj.detailImage ?? proj.image ?? '',
          proj.githubLink ?? '',
          proj.demoLink ?? '',
          proj.overview ?? '',
          proj.challenges ?? '',
        ],
      )
    })

    db.run('COMMIT;')
  } catch (err) {
    db.run('ROLLBACK;')
    throw err
  }
}

export function readPortfolioFromDb(db) {
  ensureSchema(db)
  const profileRows = queryRows(db, 'SELECT * FROM profile WHERE id = 1;')
  if (!profileRows.length) {
    writePortfolioToDb(db, defaultData)
    return JSON.parse(JSON.stringify(defaultData))
  }

  const r = profileRows[0]
  const profile = {
    siteTitle: r.site_title,
    brandName: r.brand_name,
    greetingBadge: r.greeting_badge,
    headingLine1: r.heading_line1,
    firstName: r.first_name,
    lastName: r.last_name,
    roles: safeJsonParse(r.roles_json, defaultData.profile.roles),
    heroDescription: r.hero_description,
    heroPhoto: r.hero_photo,
    heroBadges: safeJsonParse(r.hero_badges_json, defaultData.profile.heroBadges),
    aboutPhoto: r.about_photo,
    fullName: r.full_name,
    aboutRole: r.about_role,
    aboutDegree: r.about_degree,
    aboutLocation: r.about_location,
    aboutAvailability: r.about_availability,
    aboutStory1: r.about_story1,
    aboutStory2: r.about_story2,
    email: r.email,
    phone: r.phone,
    phoneHref: r.phone_href,
    location: r.location,
    githubUrl: r.github_url,
    linkedinUrl: r.linkedin_url,
    footerAbout: r.footer_about,
  }

  const stats = queryRows(db, 'SELECT value, suffix, label, icon FROM stats ORDER BY sort_order ASC;').map(
    (row) => ({
      value: Number(row.value) || 0,
      suffix: row.suffix,
      label: row.label,
      icon: row.icon || '',
    }),
  )

  const hobbies = queryRows(db, 'SELECT title, description, color FROM hobbies ORDER BY sort_order ASC;').map(
    (row) => ({
      title: row.title,
      desc: row.description,
      color: row.color,
    }),
  )

  const techCategories = queryRows(
    db,
    'SELECT label, skills_json FROM skill_categories ORDER BY sort_order ASC;',
  ).map((row) => ({
    label: row.label,
    skills: safeJsonParse(row.skills_json, []),
  }))

  const softSkills = queryRows(
    db,
    'SELECT num, title, description FROM soft_skills ORDER BY sort_order ASC;',
  ).map((row) => ({
    num: row.num,
    title: row.title,
    desc: row.description,
  }))

  const projects = queryRows(
    db,
    `SELECT slug, category, card_title, title, description, detail_lead, image, detail_image,
            github_link, demo_link, overview, challenges
     FROM projects ORDER BY sort_order ASC;`,
  ).map((row) => ({
    slug: row.slug,
    category: row.category || 'project',
    cardTitle: row.card_title,
    title: row.title,
    description: row.description,
    detailLead: row.detail_lead,
    image: row.image,
    detailImage: row.detail_image,
    githubLink: row.github_link,
    demoLink: row.demo_link || '',
    overview: row.overview,
    challenges: row.challenges,
  }))

  return {
    profile,
    stats,
    hobbies,
    techCategories,
    softSkills,
    projects,
  }
}

export async function openPortfolioDatabase({ preferSeed = false } = {}) {
  const SQL = await getSqlModule()
  if (!preferSeed) {
    try {
      const res = await fetch(`/portfolio.db?t=${Date.now()}`, { cache: 'no-store' })
      if (res.ok) {
        const buf = await res.arrayBuffer()
        if (buf.byteLength > 0) {
          const db = new SQL.Database(new Uint8Array(buf))
          ensureSchema(db)
          const countRows = queryRows(db, 'SELECT COUNT(*) AS cnt FROM profile;')
          if (countRows[0]?.cnt > 0) {
            return { db, source: 'portfolio.db' }
          }
          writePortfolioToDb(db, defaultData)
          return { db, source: 'seeded-existing' }
        }
      }
    } catch {
      // Fallback to creating a fresh in-memory SQLite DB seeded from portfolioData.json
    }
  }

  const db = new SQL.Database()
  writePortfolioToDb(db, defaultData)
  return { db, source: 'seeded-json' }
}

export async function openDatabaseFromBytes(uint8) {
  const SQL = await getSqlModule()
  const db = new SQL.Database(uint8)
  ensureSchema(db)
  return db
}

export function getDatabaseSummary(db) {
  const tables = ['profile', 'stats', 'hobbies', 'skill_categories', 'soft_skills', 'projects']
  return tables.map((table) => {
    const rows = queryRows(db, `SELECT COUNT(*) AS count FROM ${table};`)
    return { table, count: Number(rows[0]?.count || 0) }
  })
}

export function runReadOnlySql(db, sql) {
  const trimmed = (sql || '').trim()
  if (!trimmed) return { columns: [], rows: [] }
  if (!/^(select|pragma|with|explain)\b/i.test(trimmed)) {
    throw new Error('Explorer hanya mengizinkan query baca (SELECT / PRAGMA).')
  }
  const res = db.exec(trimmed)
  if (!res.length) return { columns: [], rows: [] }
  return {
    columns: res[0].columns,
    rows: res[0].values,
  }
}
