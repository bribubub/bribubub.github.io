import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import portfolioData from '../data/portfolioData.json';

// --- Particle Canvas Background ---
function ParticleCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let particles = [];
    let mouse = { x: null, y: null, radius: 120 };

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    window.addEventListener('mousemove', handleMouseMove);

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.6;
        this.speedY = (Math.random() - 0.5) * 0.6;
        this.opacity = Math.random() * 0.5 + 0.1;
      }
      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;

        // Mouse repulsion
        if (mouse.x !== null) {
          const dx = this.x - mouse.x;
          const dy = this.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            const force = (mouse.radius - dist) / mouse.radius;
            this.x += (dx / dist) * force * 2;
            this.y += (dy / dist) * force * 2;
          }
        }
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(74, 117, 255, ${this.opacity})`;
        ctx.fill();
      }
    }

    const count = Math.min(Math.floor((canvas.width * canvas.height) / 8000), 150);
    for (let i = 0; i < count; i++) {
      particles.push(new Particle());
    }

    function connectParticles() {
      for (let a = 0; a < particles.length; a++) {
        for (let b = a + 1; b < particles.length; b++) {
          const dx = particles[a].x - particles[b].x;
          const dy = particles[a].y - particles[b].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(74, 117, 255, ${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.6;
            ctx.moveTo(particles[a].x, particles[a].y);
            ctx.lineTo(particles[b].x, particles[b].y);
            ctx.stroke();
          }
        }
      }
    }

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => { p.update(); p.draw(); });
      connectParticles();
      animationId = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="home-particle-canvas" />;
}

// --- Animated Counter ---
function AnimatedCounter({ end, duration = 2000, suffix = '', prefix = '' }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const startTime = Date.now();
          const tick = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * end));
            if (progress < 1) requestAnimationFrame(tick);
          };
          tick();
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, duration]);

  return (
    <span ref={ref} className="home-counter-value">
      {prefix}{count}{suffix}
    </span>
  );
}

// --- Rotating Role Text ---
const roles = portfolioData.profile.roles;

function RotatingText() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentIndex(prev => (prev + 1) % roles.length);
        setIsVisible(true);
      }, 400);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <span className={`home-rotating-text ${isVisible ? 'visible' : ''}`}>
      {roles[currentIndex]}
    </span>
  );
}

// --- Main HomePage Component ---
function HomePage() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const { profile, stats } = portfolioData;

  return (
    <section id="home" className="home-section">
      <ParticleCanvas />

      {/* Floating geometric shapes */}
      <div className="home-floating-shapes">
        <div className="home-shape home-shape-1"></div>
        <div className="home-shape home-shape-2"></div>
        <div className="home-shape home-shape-3"></div>
        <div className="home-shape home-shape-4"></div>
      </div>

      {/* Hero Content - Asymmetric Layout */}
      <div className="home-hero">
        <div className={`home-hero-left ${loaded ? 'home-animate-in' : ''}`}>
          {/* Greeting badge */}
          <div className="home-greeting-badge" style={{ animationDelay: '0.2s' }}>
            <span className="home-badge-dot"></span>
            <span>{profile.greetingBadge}</span>
          </div>

          {/* Main heading with staggered animation */}
          <h1 className="home-heading">
            <span className="home-heading-line home-heading-line-1" style={{ animationDelay: '0.4s' }}>
              {profile.headingLine1}
            </span>
            <span className="home-heading-line home-heading-name" style={{ animationDelay: '0.6s' }}>
              {profile.firstName}
            </span>
            <span className="home-heading-line home-heading-accent" style={{ animationDelay: '0.8s' }}>
              {profile.lastName}<span className="home-heading-dot">.</span>
            </span>
          </h1>

          {/* Rotating role */}
          <div className="home-role-wrapper" style={{ animationDelay: '1s' }}>
            <span className="home-role-prefix">I'm a </span>
            <RotatingText />
          </div>

          {/* Description */}
          <p className="home-description" style={{ animationDelay: '1.2s' }}>
            {profile.heroDescription}
          </p>

          {/* CTA Buttons */}
          <div className="home-cta-group" style={{ animationDelay: '1.4s' }}>
            <Link to="/portfolio" className="home-cta-primary">
              <span>Explore My Work</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </Link>
            <Link to="/contact" className="home-cta-secondary">
              <span>Get In Touch</span>
            </Link>
          </div>

          {/* Social links */}
          <div className="home-social-row" style={{ animationDelay: '1.6s' }}>
            <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="home-social-link" aria-label="GitHub">
              <i className="fab fa-github"></i>
            </a>
            <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="home-social-link" aria-label="LinkedIn">
              <i className="fab fa-linkedin-in"></i>
            </a>
          </div>
        </div>

        {/* Right side - Creative visual */}
        <div className={`home-hero-right ${loaded ? 'home-animate-in' : ''}`}>
          <div className="home-visual-container">
            {/* Glowing ring behind photo */}
            <div className="home-glow-ring"></div>
            <div className="home-glow-ring home-glow-ring-2"></div>

            {/* Profile image */}
            <div className="home-profile-frame">
              <img src={profile.heroPhoto} alt={profile.fullName} className="home-profile-img" />
            </div>

            {/* Floating info cards */}
            {(profile.heroBadges || []).slice(0, 3).map((b, idx) => (
              <div key={b.label + idx} className={`home-float-card home-float-card-${idx + 1}`}>
                <i className={b.icon}></i>
                <span>{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="home-stats-section">
        <div className="home-stats-grid">
          {stats.map((stat, index) => (
            <div key={stat.label} className="home-stat-card" style={{ animationDelay: `${1.8 + index * 0.15}s` }}>
              <span className="home-stat-icon">{stat.icon}</span>
              <AnimatedCounter end={stat.value} suffix={stat.suffix} />
              <span className="home-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>


    </section>
  );
}

export default HomePage;