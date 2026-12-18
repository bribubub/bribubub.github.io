import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import portfolioData from '../data/portfolioData.json';

// --- Lightweight particle background ---
function AboutParticleCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let particles = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 1.5 + 0.3;
        this.speedX = (Math.random() - 0.5) * 0.4;
        this.speedY = (Math.random() - 0.5) * 0.4;
        this.opacity = Math.random() * 0.3 + 0.05;
      }
      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(74, 117, 255, ${this.opacity})`;
        ctx.fill();
      }
    }

    for (let i = 0; i < 60; i++) particles.push(new Particle());

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => { p.update(); p.draw(); });
      animationId = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="about-particle-canvas" />;
}

// --- Hobbies ---
const hobbies = portfolioData.hobbies;

function AboutPage() {
  const { profile } = portfolioData;
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <section id="about" className="about-section">
      <AboutParticleCanvas />

      {/* Floating shapes */}
      <div className="about-shapes">
        <div className="about-shape about-shape-1"></div>
        <div className="about-shape about-shape-2"></div>
        <div className="about-shape about-shape-3"></div>
      </div>

      {/* Two-column grid */}
      <div className={`about-grid ${loaded ? 'about-animate-in' : ''}`}>

        {/* ── LEFT: Profile Card ── */}
        <div className="about-left" style={{ animationDelay: '0.2s' }}>
          <div className="about-profile-card">
            {/* top gradient bar */}
            <div className="about-card-bar"></div>

            {/* Photo */}
            <div className="about-photo-frame">
              <img src={profile.aboutPhoto} alt={profile.fullName} className="about-photo" />
            </div>

            {/* Name */}
            <h2 className="about-profile-name">{profile.fullName}</h2>

            {/* Role badge */}
            <div className="about-profile-role">
              <span className="about-role-dot"></span>
              {profile.aboutRole}
            </div>

            {/* Info rows */}
            <div className="about-card-info">
              <div className="about-card-info-row">
                <i className="fas fa-graduation-cap" style={{ color: '#4a75ff' }}></i>
                <span>{profile.aboutDegree}</span>
              </div>
              <div className="about-card-info-row">
                <i className="fas fa-map-marker-alt" style={{ color: '#00c6ff' }}></i>
                <span>{profile.aboutLocation}</span>
              </div>
              <div className="about-card-info-row">
                <i className="fas fa-circle" style={{ color: '#22c55e', fontSize: '0.6rem' }}></i>
                <span>{profile.aboutAvailability}</span>
              </div>
            </div>

            {/* Divider */}
            <div className="about-card-divider"></div>

            {/* Social */}
            <div className="about-profile-socials">
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="about-social-btn" aria-label="GitHub">
                <i className="fab fa-github"></i>
              </a>
              <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="about-social-btn" aria-label="LinkedIn">
                <i className="fab fa-linkedin-in"></i>
              </a>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Content ── */}
        <div className="about-right">

          {/* Page header */}
          <div className="about-page-header" style={{ animationDelay: '0.3s' }}>
            <span className="about-page-label">Get to know me</span>
            <h1 className="about-page-title">
              About <span className="about-title-accent">Me</span>
            </h1>
            <div className="about-title-line"></div>
          </div>

          {/* Story */}
          <div className="about-story" style={{ animationDelay: '0.45s' }}>
            <p className="about-story-text">{profile.aboutStory1}</p>
            <p className="about-story-text">{profile.aboutStory2}</p>
          </div>

          {/* Hobbies */}
          <div className="about-what-i-do" style={{ animationDelay: '0.6s' }}>
            <h3 className="about-section-subtitle">Hobbies</h3>
            <div className="about-do-grid">
              {hobbies.map((item) => (
                <div key={item.title} className="about-do-card about-do-card--no-icon">
                  <div className="about-do-accent" style={{ background: item.color }}></div>
                  <div>
                    <h4 className="about-do-title" style={{ color: item.color }}>{item.title}</h4>
                    <p className="about-do-desc">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="about-cta" style={{ animationDelay: '0.75s' }}>
            <Link to="/contact" className="home-cta-primary">
              <span>Let's Connect</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </Link>
            <Link to="/portfolio" className="home-cta-secondary">
              <span>See My Work</span>
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}

export default AboutPage;