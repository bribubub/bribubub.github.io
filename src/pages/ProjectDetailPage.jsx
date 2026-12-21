import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { projects } from '../data/projectsData';

// --- Particle canvas (same as other pages) ---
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
        p.x += p.vx; p.y += p.vy;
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

// --- GitHub icon ---
const GithubIcon = () => (
  <svg fill="currentColor" viewBox="0 0 24 24" width="18" height="18">
    <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.475.088.687-.206.687-.457 0-.223-.008-.813-.013-1.636-2.782.603-3.37-1.34-3.37-1.34-.454-1.15-1.11-1.462-1.11-1.462-.908-.62.068-.608.068-.608 1.007.073 1.532 1.03 1.532 1.03.89 1.528 2.336 1.085 2.903.829.09-.643.349-1.085.635-1.336-2.22-.25-4.555-1.11-4.555-4.945 0-1.09.39-1.986 1.029-2.684-.103-.252-.446-1.272.097-2.659 0 0 .84-.27 2.75 1.025A9.643 9.643 0 0112 6.844c.85.006 1.7.113 2.508.337 1.909-1.295 2.748-1.025 2.748-1.025.542 1.387.2 2.407.098 2.659.64.698 1.028 1.594 1.028 2.684 0 3.844-2.339 4.69-4.565 4.935.359.309.678.92.678 1.855 0 1.336-.012 2.417-.012 2.747 0 .254.209.55.694.456C20.137 20.19 23 16.42 23 12.017 23 6.484 18.522 2 13 2h-1z" clipRule="evenodd" />
  </svg>
);

// --- External demo icon ---
const ExternalIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

// --- Back arrow icon ---
const ArrowLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);

// --- Main component ---
function ProjectDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 80);
    return () => clearTimeout(t);
  }, []);

  const project = projects.find(p => p.slug === slug);
  const isInternship = project?.category === 'internship';

  // --- Not found state ---
  if (!project) {
    return (
      <section className="portfolio-section">
        <ParticleCanvas />
        <div className="portfolio-shapes">
          <div className="portfolio-shape portfolio-shape-1" />
          <div className="portfolio-shape portfolio-shape-2" />
        </div>
        <div className="pdetail-notfound">
          <h1 className="pdetail-notfound-title">Project Not Found</h1>
          <p className="pdetail-notfound-sub">The project you are looking for does not exist.</p>
          <Link to="/portfolio" className="pdetail-btn-back-link">← Back to Projects</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="portfolio-section">
      <ParticleCanvas />

      <div className="portfolio-shapes">
        <div className="portfolio-shape portfolio-shape-1" />
        <div className="portfolio-shape portfolio-shape-2" />
        <div className="portfolio-shape portfolio-shape-3" />
      </div>

      <div className={`pdetail-container${animated ? ' pdetail-animate-in' : ''}`}>

        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="pdetail-back-btn"
          style={{ animationDelay: '0.05s' }}
        >
          <ArrowLeft />
          Back to Projects
        </button>

        {/* Hero image + title card */}
        <div className="pdetail-hero" style={{ animationDelay: '0.12s' }}>
          <div className="pdetail-hero-img-wrap">
            <img src={project.detailImage || project.image} alt={project.title} className="pdetail-hero-img" />
            <div className="pdetail-hero-img-overlay" />
          </div>
          <div className="pdetail-hero-badge">
            <span className="pdetail-hero-label">{isInternship ? 'Internship' : 'Project'}</span>
            <h1 className="pdetail-hero-title">{project.title}</h1>
          </div>
        </div>

        {/* Content card */}
        <div className="pdetail-card" style={{ animationDelay: '0.22s' }}>
          <div className="pdetail-card-bar" />

          {/* Description */}
          {project.detailLead && (
            <p className="pdetail-lead">{project.detailLead}</p>
          )}

          {/* Overview */}
          {project.overview && (
            <div className="pdetail-section">
              <h2 className="pdetail-section-title">
                <span className="pdetail-section-dot" />
                {isInternship ? 'Internship Overview' : 'Project Overview'}
              </h2>
              <p className="pdetail-section-body">{project.overview}</p>
            </div>
          )}

          {/* Challenges */}
          {project.challenges && (
            <div className="pdetail-section">
              <h2 className="pdetail-section-title">
                <span className="pdetail-section-dot" />
                Challenges
              </h2>
              <p className="pdetail-section-body">{project.challenges}</p>
            </div>
          )}

          {/* Demo & GitHub links */}
          {(project.demoLink || project.githubLink) && (
            <div className="pdetail-actions">
              {project.demoLink && (
                <a
                  href={project.demoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pdetail-demo-btn"
                >
                  <ExternalIcon />
                  Live Demo
                </a>
              )}
              {project.githubLink && (
                <a
                  href={project.githubLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pdetail-github-btn"
                >
                  <GithubIcon />
                  View on GitHub
                </a>
              )}
            </div>
          )}
        </div>

      </div>
    </section>
  );
}

export default ProjectDetailPage;

