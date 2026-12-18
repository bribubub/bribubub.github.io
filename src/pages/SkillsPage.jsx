import React, { useEffect, useRef, useState } from 'react';
import portfolioData from '../data/portfolioData.json';

// --- Data ---
const techCategories = portfolioData.techCategories;
const softSkills = portfolioData.softSkills;

// --- Lightweight particle bg ---
function SkillsParticleCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    const particles = [];
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
    resize();
    window.addEventListener('resize', resize);
    class P {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.r = Math.random() * 1.4 + 0.3;
        this.sx = (Math.random() - 0.5) * 0.35;
        this.sy = (Math.random() - 0.5) * 0.35;
        this.o = Math.random() * 0.25 + 0.04;
      }
      step() {
        this.x += this.sx; this.y += this.sy;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(74,117,255,${this.o})`;
        ctx.fill();
      }
    }
    for (let i = 0; i < 55; i++) particles.push(new P());
    function loop() { ctx.clearRect(0, 0, canvas.width, canvas.height); particles.forEach(p => { p.step(); p.draw(); }); animId = requestAnimationFrame(loop); }
    loop();
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={canvasRef} className="skills-particle-canvas" />;
}

// --- Main ---
function SkillsPage() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), 80); return () => clearTimeout(t); }, []);

  return (
    <section id="skills" className="skills-section">
      <SkillsParticleCanvas />

      {/* Floating shapes */}
      <div className="skills-shapes">
        <div className="skills-shape skills-shape-1"></div>
        <div className="skills-shape skills-shape-2"></div>
        <div className="skills-shape skills-shape-3"></div>
      </div>

      <div className={`skills-container ${loaded ? 'skills-animate-in' : ''}`}>

        {/* ── Page Header ── */}
        <div className="skills-page-header" style={{ animationDelay: '0.1s' }}>
          <span className="skills-page-label">What I know</span>
          <h1 className="skills-page-title">
            My <span className="skills-title-accent">Skills</span>
          </h1>
          <div className="skills-title-line"></div>
        </div>

        {/* ── Two-column layout ── */}
        <div className="skills-grid">

          {/* LEFT: Technical Skills */}
          <div className="skills-left" style={{ animationDelay: '0.25s' }}>
            <div className="skills-card">
              <div className="skills-card-bar"></div>
              <h2 className="skills-card-title">Technical Skills</h2>

              {techCategories.map((cat) => (
                <div key={cat.label} className="skills-category">
                  <span className="skills-category-label">
                    {cat.label}
                  </span>
                  <div className="skills-tags">
                    {cat.skills.map((skill) => (
                      <span key={skill} className="skills-tag">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Soft Skills */}
          <div className="skills-right" style={{ animationDelay: '0.4s' }}>
            <div className="skills-card">
              <div className="skills-card-bar skills-card-bar--cyan"></div>
              <h2 className="skills-card-title">Soft Skills</h2>

              <div className="skills-soft-grid">
                {softSkills.map((s) => (
                  <div key={s.num} className="skills-soft-card">
                    <span className="skills-soft-num">{s.num}</span>
                    <h3 className="skills-soft-title">{s.title}</h3>
                    <p className="skills-soft-desc">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

export default SkillsPage;