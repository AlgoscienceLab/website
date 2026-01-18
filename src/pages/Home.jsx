import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  FaRocket, FaLightbulb, FaCog, FaUsers, FaChartLine, FaCode, FaArrowRight,
  FaMicrochip, FaServer, FaLaptopCode, FaGraduationCap, FaAward, FaStar,
  FaCheckCircle, FaHeadset, FaClock, FaGlobe, FaMemory, FaProjectDiagram,
  FaCube, FaDrawPolygon, FaSitemap, FaLayerGroup, FaMicroscope, FaIndustry
} from 'react-icons/fa';
import './Home.css';

const Home = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const features = [
    {
      icon: <FaMicrochip />,
      title: 'IC Design',
      description: 'Full custom and semi-custom IC design from concept to tape-out',
      color: 'var(--gold)'
    },
    {
      icon: <FaMemory />,
      title: 'RTL Design',
      description: 'Register Transfer Level design and verification for complex systems',
      color: 'var(--light-gold)'
    },
    {
      icon: <FaDrawPolygon />,
      title: 'Layout Design',
      description: 'Physical layout design and optimization for advanced process nodes',
      color: 'var(--text-gold)'
    },
    {
      icon: <FaCube />,
      title: 'IC Packaging',
      description: 'Complete package design solutions from die to final assembly',
      color: 'var(--glow-gold)'
    }
  ];

  const services = [
    {
      icon: <FaMicrochip />,
      title: 'Cadence Virtuoso Design',
      description: 'Expert analog and mixed-signal IC design using Cadence Virtuoso platform. Complete schematic capture, simulation, and layout services',
      color: 'var(--gold)'
    },
    {
      icon: <FaProjectDiagram />,
      title: 'RTL to GDSII Flow',
      description: 'Complete digital design flow from RTL coding through synthesis, place & route, to final GDSII tape-out with timing closure',
      color: 'var(--light-gold)'
    },
    {
      icon: <FaLayerGroup />,
      title: 'Physical Design',
      description: 'Floor planning, placement, clock tree synthesis, routing, and physical verification for advanced technology nodes',
      color: 'var(--text-gold)'
    },
    {
      icon: <FaCube />,
      title: 'IC Package Design',
      description: 'Wire bonding, flip-chip, BGA, and advanced packaging solutions with thermal and signal integrity analysis',
      color: 'var(--glow-gold)'
    },
    {
      icon: <FaMicroscope />,
      title: 'DFT & Verification',
      description: 'Design for Test implementation, ATPG, functional verification, timing analysis, and design rule checking',
      color: 'var(--dark-gold)'
    },
    {
      icon: <FaIndustry />,
      title: 'Process Migration',
      description: 'Technology node migration services, design porting, and optimization for latest foundry processes',
      color: 'var(--gold)'
    }
  ];

  const expertise = [
    { icon: <FaMicrochip />, title: 'Projects Completed', count: '15+', color: 'var(--gold)' },
    { icon: <FaMemory />, title: 'RTL Designs', count: '10+', color: 'var(--light-gold)' },
    { icon: <FaDrawPolygon />, title: 'Layout Projects', count: '8+', color: 'var(--text-gold)' },
    { icon: <FaCube />, title: 'Clients Served', count: '5+', color: 'var(--glow-gold)' }
  ];

  const achievements = [
    { icon: <FaAward />, text: 'Fresh Perspective', color: 'var(--gold)' },
    { icon: <FaStar />, text: 'Quality Focused', color: 'var(--light-gold)' },
    { icon: <FaCheckCircle />, text: 'Dedicated Team', color: 'var(--text-gold)' },
    { icon: <FaHeadset />, text: '24/7 Support', color: 'var(--glow-gold)' },
    { icon: <FaClock />, text: 'Fast Delivery', color: 'var(--dark-gold)' },
    { icon: <FaGlobe />, text: 'Modern Solutions', color: 'var(--gold)' }
  ];

  return (
    <div className="home">
      {/* Particles Background */}
      <div className="particles-container">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 10}s`,
              animationDuration: `${15 + Math.random() * 10}s`
            }}
          />
        ))}
      </div>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-bg" aria-hidden="true" data-video-poster="/Resources/preview/capture_251104_214240.png">
          {/**
           * Decorative YouTube background (muted autoplay, loop).
           * - Respects prefers-reduced-motion and small-screen/mobile to avoid forced autoplay.
           * - Uses a poster fallback from /Resources/preview/
           */}
          {typeof window !== 'undefined' && (
            <VideoBackground />
          )}
        </div>
        <div className="container">
          <div className="hero-content fade-in-up">
            <div className="hero-badge glass">
              <FaRocket /> Welcome to the Future
            </div>
            <h1 className="hero-title">
              <span className="rainbow-text">Algo Science Lab</span>
              <br />
              Semiconductor Design Excellence
            </h1>
            <p className="hero-description">
              Leading semiconductor design agency specializing in Cadence Virtuoso, RTL to GDSII flows, 
              and advanced IC package design. From concept to tape-out, we deliver silicon success.
            </p>
            <div className="hero-buttons">
              <Link to="/about" className="btn-gold">
                Explore More <FaArrowRight />
              </Link>
              <Link to="/contact" className="btn-outline-gold">
                Get in Touch
              </Link>
            </div>
          </div>
        </div>
        <div className="scroll-indicator">
          <div className="mouse"></div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <div className="section-header fade-in">
            <h2 className="section-title">
              What We <span className="rainbow-text">Deliver</span>
            </h2>
            <p className="section-subtitle">
              Comprehensive semiconductor design services from schematic to silicon
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, index) => (
              <div
                key={index}
                className="feature-card glass glass-hover fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="feature-icon" style={{ color: feature.color }}>{feature.icon}</div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="services">
        <div className="container">
          <div className="section-header fade-in">
            <h2 className="section-title">
              Our <span className="rainbow-text">Design Services</span>
            </h2>
            <p className="section-subtitle">
              End-to-end semiconductor design solutions with proven methodologies
            </p>
          </div>

          <div className="services-grid">
            {services.map((service, index) => (
              <div
                key={index}
                className="service-card glass glass-hover fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="service-icon-wrapper">
                  <div className="service-icon" style={{ color: service.color }}>
                    {service.icon}
                  </div>
                </div>
                <h3 className="service-title">{service.title}</h3>
                <p className="service-description">{service.description}</p>
                <Link to="/contact" className="service-link">
                  Learn More <FaArrowRight />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Expertise Section */}
      <section className="expertise">
        <div className="container">
          <div className="section-header fade-in">
            <h2 className="section-title">
              Design <span className="rainbow-text">Track Record</span>
            </h2>
          </div>

          <div className="expertise-grid">
            {expertise.map((item, index) => (
              <div
                key={index}
                className="expertise-card glass glass-hover fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="expertise-icon" style={{ color: item.color }}>
                  {item.icon}
                </div>
                <div className="expertise-count rainbow-text">{item.count}</div>
                <div className="expertise-title">{item.title}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Achievements Section */}
      <section className="achievements-home">
        <div className="container">
          <div className="section-header fade-in">
            <h2 className="section-title">
              Why Choose <span className="rainbow-text">Us</span>
            </h2>
          </div>

          <div className="achievements-grid">
            {achievements.map((achievement, index) => (
              <div
                key={index}
                className="achievement-badge glass glass-hover fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="achievement-icon" style={{ color: achievement.color }}>
                  {achievement.icon}
                </div>
                <div className="achievement-text">{achievement.text}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-item glass fade-in-up">
              <div className="stat-number gold-text">2025</div>
              <div className="stat-label">Founded</div>
            </div>
            <div className="stat-item glass fade-in-up" style={{ animationDelay: '0.1s' }}>
              <div className="stat-number gold-text">2+</div>
              <div className="stat-label">Years Experience</div>
            </div>
            <div className="stat-item glass fade-in-up" style={{ animationDelay: '0.2s' }}>
              <div className="stat-number gold-text">&lt;10</div>
              <div className="stat-label">Team Members</div>
            </div>
            <div className="stat-item glass fade-in-up" style={{ animationDelay: '0.3s' }}>
              <div className="stat-number gold-text">100%</div>
              <div className="stat-label">Client Satisfaction</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <div className="cta-content glass fade-in-up">
            <FaUsers className="cta-icon" />
            <h2>Ready to Design Your Next IC?</h2>
            <p>Partner with us for your semiconductor design journey from RTL to GDSII</p>
            <Link to="/contact" className="btn-gold">
              Start Your Project <FaArrowRight />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};


/* ----------------------
   Video background helper
   ---------------------- */
const YT_ID = '140DRUn7r1E';

function VideoBackground() {
  const [shouldLoad, setShouldLoad] = useState(false);
  const wrapperRef = React.useRef(null);
  const [visible, setVisible] = useState(true); // controls whether wrapper is shown

  // -- Hook A: decide whether we should load the video (runs once)
  useEffect(() => {
    const isReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLargeScreen = window.innerWidth >= 640;
    if (!isReduced && isLargeScreen) setShouldLoad(true);

    const onResize = () => {
      if (!isReduced && window.innerWidth >= 640) setShouldLoad(true);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  // -- Hook B: compute & keep the wrapper height in sync (DECLARED UNCONDITIONALLY)
  useEffect(() => {
    if (!shouldLoad) return;
    const el = wrapperRef.current;
    if (!el) return;

    const update = () => {
      const hero = document.querySelector('.hero');
      const navbar = document.querySelector('.navbar');
      if (!hero) return;

      const heroRect = hero.getBoundingClientRect();
      const headerH = navbar ? navbar.getBoundingClientRect().height : 0;
      const desired = Math.max(heroRect.bottom, headerH + 80);
      const maxH = Math.round(window.innerHeight * 1.5);
      el.style.height = `${Math.min(Math.round(desired), maxH)}px`;
      el.style.top = '0';
      el.style.left = '0';
      el.style.right = '0';
    };

    update();

    let raf = null;
    const onResize = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    const onScroll = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });

    const navbarEl = document.querySelector('.navbar');
    let mo = null;
    if (navbarEl && window.MutationObserver) {
      mo = new MutationObserver(update);
      mo.observe(navbarEl, { attributes: true, attributeFilter: ['class'] });
    }

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      if (mo) mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [shouldLoad]);

  // -- Hook C: observe the hero's intersection to hide the video once user scrolls past it
  useEffect(() => {
    if (!shouldLoad) return; // don't observe if video isn't loaded

    const heroEl = document.querySelector('.hero');
    const wrapperEl = wrapperRef.current;
    if (!heroEl || !wrapperEl || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        // visible if hero intersects the viewport by at least 5% — prevents flicker
        const isVisible = e.isIntersecting && e.intersectionRatio > 0.05;
        setVisible(isVisible);
        wrapperEl.datasetVisible = isVisible ? 'true' : 'false';
      },
      { root: null, threshold: [0, 0.05, 0.25, 0.5, 1] }
    );

    io.observe(heroEl);
    return () => io.disconnect();
  }, [shouldLoad]);

  // keep rendering minimal until shouldLoad is true
  if (!shouldLoad) return null;

  const src = `https://www.youtube.com/embed/${YT_ID}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=${YT_ID}&iv_load_policy=3`;

  return (
    <div
      ref={wrapperRef}
      className="hero-video-wrapper"
      aria-hidden="true"
      data-visible={visible ? 'true' : 'false'}
      style={{ height: '100vh' }}
    >
      <iframe
        className="hero-video-iframe"
        src={src}
        title=""
        tabIndex={-1}
        loading="lazy"
        allow="autoplay; fullscreen; picture-in-picture"
      />
    </div>
  );
}

export default Home;
