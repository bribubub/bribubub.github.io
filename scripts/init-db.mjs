import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const JSON_PATH = path.join(ROOT, 'src', 'data', 'portfolioData.json')
const DB_PATH = path.join(ROOT, 'public', 'portfolio.db')
const WASM_PATH = path.join(ROOT, 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')

const data = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'))
const SQL = await initSqlJs({
  wasmBinary: fs.readFileSync(WASM_PATH),
})

const db = new SQL.Database()

db.run(`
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
`)

const p = data.profile
db.run(
  `INSERT INTO profile (
    id, site_title, brand_name, greeting_badge, heading_line1, first_name, last_name,
    roles_json, hero_description, hero_photo, hero_badges_json, about_photo, full_name,
    about_role, about_degree, about_location, about_availability, about_story1, about_story2,
    email, phone, phone_href, location, github_url, linkedin_url, footer_about
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
  [
    1,
    p.siteTitle,
    p.brandName,
    p.greetingBadge,
    p.headingLine1,
    p.firstName,
    p.lastName,
    JSON.stringify(p.roles),
    p.heroDescription,
    p.heroPhoto,
    JSON.stringify(p.heroBadges),
    p.aboutPhoto,
    p.fullName,
    p.aboutRole,
    p.aboutDegree,
    p.aboutLocation,
    p.aboutAvailability,
    p.aboutStory1,
    p.aboutStory2,
    p.email,
    p.phone,
    p.phoneHref,
    p.location,
    p.githubUrl,
    p.linkedinUrl,
    p.footerAbout,
  ],
)

data.stats.forEach((s, idx) => {
  db.run('INSERT INTO stats (sort_order, value, suffix, label, icon) VALUES (?, ?, ?, ?, ?);', [
    idx,
    Number(s.value) || 0,
    s.suffix,
    s.label,
    s.icon || '',
  ])
})

data.hobbies.forEach((h, idx) => {
  db.run('INSERT INTO hobbies (sort_order, title, description, color) VALUES (?, ?, ?, ?);', [
    idx,
    h.title,
    h.desc,
    h.color,
  ])
})

data.techCategories.forEach((c, idx) => {
  db.run('INSERT INTO skill_categories (sort_order, label, skills_json) VALUES (?, ?, ?);', [
    idx,
    c.label,
    JSON.stringify(c.skills),
  ])
})

data.softSkills.forEach((s, idx) => {
  db.run('INSERT INTO soft_skills (sort_order, num, title, description) VALUES (?, ?, ?, ?);', [
    idx,
    s.num,
    s.title,
    s.desc,
  ])
})

data.projects.forEach((proj, idx) => {
  db.run(
    `INSERT INTO projects (
      sort_order, slug, category, card_title, title, description, detail_lead,
      image, detail_image, github_link, demo_link, overview, challenges
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      idx,
      proj.slug,
      proj.category === 'internship' ? 'internship' : 'project',
      proj.cardTitle || proj.title,
      proj.title,
      proj.description || '',
      proj.detailLead || '',
      proj.image,
      proj.detailImage || proj.image,
      proj.githubLink || '',
      proj.demoLink || '',
      proj.overview || '',
      proj.challenges || '',
    ],
  )
})

const bytes = db.export()
fs.writeFileSync(DB_PATH, Buffer.from(bytes))
db.close()

console.log(`Generated ${DB_PATH} (${bytes.byteLength} bytes)`)
