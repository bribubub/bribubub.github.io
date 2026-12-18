import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import portfolioData from './data/portfolioData.json';

// Import komponen Anda
import Header from './components/header';
import Footer from './components/footer';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import ProjectsPage from './pages/ProjectsPage';
import ContactPage from './pages/ContactPage';
import SkillsPage from './pages/SkillsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';

const AdminPage = lazy(() => import('./pages/AdminPage'));

// Import CSS Anda
import './App.css';
import './styles/home.css';
import './styles/about.css';
import './styles/skills.css';
import './styles/portfolio.css';
import './styles/contact.css';

function App() {
  const location = useLocation();
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  useEffect(() => {
    if (!isAdminRoute && portfolioData?.profile?.siteTitle) {
      document.title = portfolioData.profile.siteTitle;
    }
  }, [isAdminRoute]);
  
  // Music State Logic (currently disabled in JSX)
  // const [isPlaying, setIsPlaying] = useState(false);
  // const audioRef = useRef(new Audio('/SESUNGGUHNYA.mp3'));
  // useEffect(() => { audioRef.current.loop = true; }, []);
  // const toggleMusic = () => { ... };

  useEffect(() => {
    if (isAdminRoute) return;
    const animateElements = document.querySelectorAll('[data-animate]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const element = entry.target;
          const animationType = element.dataset.animate;
          element.classList.remove('opacity-0');
          element.style.animation = 'none';
          void element.offsetWidth; 
          element.style.animation = null;
          element.classList.add(`animated-${animationType}`);
          observer.unobserve(element);
        }
      });
    }, { threshold: 0.1 });

    animateElements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [location, isAdminRoute]);

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100vh',
              background: '#0b101d',
              color: '#e2e8f0',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            Memuat Admin CMS...
          </div>
        }
      >
        <AdminPage />
      </Suspense>
    );
  }

  return (
    <div className="portfolio-app-container">
      <Header />

      {/* Floating Flying Music Icon */}
      {/* <button 
        className={`floating-music-btn ${isPlaying ? 'is-playing' : ''}`} 
        onClick={toggleMusic}
        aria-label="Toggle Music"
      >
        <div className="music-icon-wrapper">
          <i className={`fas ${isPlaying ? 'fa-compact-disc fa-spin' : 'fa-play'}`}></i>
        </div>
        {isPlaying && (
          <div className="music-waves">
            <span></span><span></span><span></span>
          </div>
        )}
      </button> */}

      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/portfolio" element={<ProjectsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="portfolio/:slug" element={<ProjectDetailPage />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}

export default App;