import React, { useState, useRef, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import portfolioData from '../data/portfolioData.json';

// --- Particle canvas (same as all pages) ---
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

  return <canvas ref={canvasRef} className="contact-particle-canvas" />;
}

// --- Minimal inline SVGs (no icon libraries) ---
const IconLinkedIn = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
  </svg>
);

const IconGithub = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
    <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.475.088.687-.206.687-.457 0-.223-.008-.813-.013-1.636-2.782.603-3.37-1.34-3.37-1.34-.454-1.15-1.11-1.462-1.11-1.462-.908-.62.068-.608.068-.608 1.007.073 1.532 1.03 1.532 1.03.89 1.528 2.336 1.085 2.903.829.09-.643.349-1.085.635-1.336-2.22-.25-4.555-1.11-4.555-4.945 0-1.09.39-1.986 1.029-2.684-.103-.252-.446-1.272.097-2.659 0 0 .84-.27 2.75 1.025A9.643 9.643 0 0112 6.844c.85.006 1.7.113 2.508.337 1.909-1.295 2.748-1.025 2.748-1.025.542 1.387.2 2.407.098 2.659.64.698 1.028 1.594 1.028 2.684 0 3.844-2.339 4.69-4.565 4.935.359.309.678.92.678 1.855 0 1.336-.012 2.417-.012 2.747 0 .254.209.55.694.456C20.137 20.19 23 16.42 23 12.017 23 6.484 18.522 2 13 2h-1z" clipRule="evenodd"/>
  </svg>
);

const IconSend = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"/>
  </svg>
);

// --- Main component ---
function ContactPage() {
  const { profile } = portfolioData;
  const form = useRef();
  const [status, setStatus] = useState('');
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 80);
    return () => clearTimeout(t);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatus('Sending...');
    emailjs.sendForm(
      'service_npdjdgg',
      'template_tvt6de5',
      form.current,
      '_cPXMwdoKLiLG3I9V'
    ).then(() => {
      setStatus('success');
      form.current.reset();
      setTimeout(() => setStatus(''), 5000);
    }, () => {
      setStatus('error');
      setTimeout(() => setStatus(''), 5000);
    });
  };

  return (
    <section className="contact-section">
      <ParticleCanvas />

      <div className="contact-shapes">
        <div className="contact-shape contact-shape-1" />
        <div className="contact-shape contact-shape-2" />
        <div className="contact-shape contact-shape-3" />
      </div>

      <div className={`contact-container${animated ? ' contact-animate-in' : ''}`}>

        {/* Header */}
        <div className="contact-page-header" style={{ animationDelay: '0.05s' }}>
          <span className="contact-page-label">Contact</span>
          <h1 className="contact-page-title">
            Let's <span className="contact-title-accent">Connect</span>
          </h1>
          <p className="contact-title-sub">Have a project in mind or just want to say hi?</p>
          <div className="contact-title-line" />
        </div>

        {/* Two-column grid */}
        <div className="contact-grid" style={{ animationDelay: '0.2s' }}>

          {/* LEFT — Info */}
          <div className="contact-card" style={{ animationDelay: '0.25s' }}>
            <div className="contact-card-bar" />
            <h2 className="contact-card-title">Reach Out</h2>

            <ul className="contact-info-list">
              <li className="contact-info-item">
                <span className="contact-info-item-label">Email</span>
                <a href={`mailto:${profile.email}`} className="contact-info-item-value">
                  {profile.email}
                </a>
              </li>
              <li className="contact-info-item">
                <span className="contact-info-item-label">Location</span>
                <span className="contact-info-item-value">{profile.location}</span>
              </li>
            </ul>

            <p className="contact-social-title">Find Me Online</p>
            <div className="contact-social-list">
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-social-link"
              >
                <IconLinkedIn />
                LinkedIn
              </a>
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-social-link"
              >
                <IconGithub />
                GitHub
              </a>
            </div>
          </div>

          {/* RIGHT — Form */}
          <div className="contact-card" style={{ animationDelay: '0.35s' }}>
            <div className="contact-card-bar" />
            <h2 className="contact-card-title">Send a Message</h2>

            <form ref={form} onSubmit={handleSubmit} className="contact-form">
              <div className="contact-field">
                <label htmlFor="name" className="contact-label">Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="contact-input"
                  placeholder="Your name"
                  required
                />
              </div>

              <div className="contact-field">
                <label htmlFor="email" className="contact-label">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="contact-input"
                  placeholder="your.email@example.com"
                  required
                />
              </div>

              <div className="contact-field">
                <label htmlFor="message" className="contact-label">Message</label>
                <textarea
                  id="message"
                  name="message"
                  rows="6"
                  className="contact-textarea"
                  placeholder="Your message..."
                  required
                />
              </div>

              <button
                type="submit"
                className="contact-submit-btn"
                disabled={status === 'Sending...'}
              >
                <IconSend />
                {status === 'Sending...' ? 'Sending...' : 'Send Message'}
              </button>

              {status === 'success' && (
                <p className="contact-status contact-status--success">
                  Message sent successfully!
                </p>
              )}
              {status === 'error' && (
                <p className="contact-status contact-status--error">
                  Failed to send. Please try again.
                </p>
              )}
            </form>
          </div>

        </div>
      </div>
    </section>
  );
}

export default ContactPage;
