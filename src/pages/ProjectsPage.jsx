import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import portfolioData from '../data/portfolioData.json';

// --- Project data ---
const projects = portfolioData.projects;

// --- Lightweight particle background ---
function ParticleCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const COUNT = 55;
    const particles = Array.from({ length: COUNT }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.4 + 0.1,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(74, 117, 255, ${p.alpha})`;
        ctx.fill();
      });
      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="portfolio-particle-canvas" />;
}

// --- Main page component ---
function ProjectsPage() {
  const containerRef = useRef(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 80);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="portfolio-section">
      {/* Particle background */}
      <ParticleCanvas />

      {/* Floating ambient shapes */}
      <div className="portfolio-shapes">
        <div className="portfolio-shape portfolio-shape-1" />
        <div className="portfolio-shape portfolio-shape-2" />
        <div className="portfolio-shape portfolio-shape-3" />
      </div>

      {/* Main content */}
      <div
        ref={containerRef}
        className={`portfolio-container${animated ? ' portfolio-animate-in' : ''}`}
      >
        {/* Header */}
        <div className="portfolio-page-header" style={{ animationDelay: '0.05s' }}>
          <span className="portfolio-page-label">My Work</span>
          <h1 className="portfolio-page-title">
            Selected <span className="portfolio-title-accent">Projects</span>
          </h1>
          <p className="portfolio-title-sub">
            A collection of projects I've built to sharpen my skills.
          </p>
          <div className="portfolio-title-line" />
        </div>

        {/* Grid */}
        <div className="portfolio-grid" style={{ animationDelay: '0.2s' }}>
          {projects.map((project, index) => (
            <Link
              key={project.slug}
              to={`/portfolio/${project.slug}`}
              className="portfolio-card"
              style={{ animationDelay: `${0.2 + index * 0.08}s` }}
            >
              <img
                src={project.image}
                alt={project.cardTitle || project.title}
                className="portfolio-card-img"
              />
              <div className="portfolio-card-overlay" />
              <div className="portfolio-card-body">
                <h3 className="portfolio-card-title">{project.cardTitle || project.title}</h3>
                {project.description && (
                  <p className="portfolio-card-desc">{project.description}</p>
                )}
                <span className="portfolio-card-cta">
                  View Project
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ProjectsPage;
