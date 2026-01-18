import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FaRocket, FaArrowRight, FaUsers, FaMicrochip, FaMemory, FaProjectDiagram,
  FaCube, FaDrawPolygon, FaLayerGroup, FaMicroscope, FaIndustry,
  FaAward, FaStar, FaCheckCircle, FaHeadset, FaClock, FaGlobe
} from 'react-icons/fa';
import './Home.css';

const FEATURES = [
  { icon: FaMicrochip, title: 'IC Design', text: 'Full custom and semi-custom IC design from concept to tape-out' },
  { icon: FaMemory, title: 'RTL Design', text: 'Register Transfer Level design and verification for complex systems' },
  { icon: FaDrawPolygon, title: 'Layout Design', text: 'Physical layout design and optimization for advanced process nodes' },
  { icon: FaCube, title: 'IC Packaging', text: 'Complete package design solutions from die to final assembly' }
];

const SERVICES = [
  { icon: FaMicrochip, title: 'Cadence Virtuoso', text: 'Expert analog and mixed-signal IC design with complete schematic capture and simulation' },
  { icon: FaProjectDiagram, title: 'RTL to GDSII', text: 'Complete digital design flow from RTL through synthesis to final GDSII tape-out' },
  { icon: FaLayerGroup, title: 'Physical Design', text: 'Floor planning, placement, CTS, routing, and physical verification' },
  { icon: FaCube, title: 'IC Packaging', text: 'Wire bonding, flip-chip, BGA with thermal and signal integrity analysis' },
  { icon: FaMicroscope, title: 'DFT & Verification', text: 'Design for Test, ATPG, functional verification, and timing analysis' },
  { icon: FaIndustry, title: 'Process Migration', text: 'Technology node migration and optimization for latest foundry processes' }
];

const HIGHLIGHTS = [
  { icon: FaAward, text: 'Fresh Perspective' },
  { icon: FaStar, text: 'Quality Focused' },
  { icon: FaCheckCircle, text: 'Dedicated Team' },
  { icon: FaHeadset, text: '24/7 Support' },
  { icon: FaClock, text: 'Fast Delivery' },
  { icon: FaGlobe, text: 'Modern Solutions' }
];

const Home = () => {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <main className="home">
      {/* Particles */}
      <aside className="particles" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 15}s`, animationDuration: `${20 + Math.random() * 15}s` }} />
        ))}
      </aside>

      {/* Hero */}
      <section className="hero">
        <VideoPlayer />
        <hgroup className="hero-text">
          <span className="badge"><FaRocket /> Semiconductor Design Agency</span>
          <h1><em>Algo Science Lab</em><br />Silicon Excellence</h1>
          <p>Leading semiconductor design agency specializing in Cadence Virtuoso, RTL to GDSII flows, and advanced IC package design.</p>
          <nav>
            <Link to="/about" className="btn-gold"><FaArrowRight /> Explore More</Link>
            <Link to="/contact" className="btn-outline">Get in Touch</Link>
          </nav>
        </hgroup>
        <mark className="scroll-indicator" aria-hidden="true" />
      </section>

      {/* Features */}
      <section className="features">
        <header>
          <h2>What We <em>Deliver</em></h2>
          <p>Comprehensive semiconductor design from schematic to silicon</p>
        </header>
        <ul>
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <li key={i} style={{ animationDelay: `${i * 0.1}s` }}>
              <Icon /><h3>{title}</h3><p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Services */}
      <section className="services">
        <header>
          <h2>Our <em>Design Services</em></h2>
          <p>End-to-end semiconductor solutions with proven methodologies</p>
        </header>
        <ul>
          {SERVICES.map(({ icon: Icon, title, text }, i) => (
            <li key={i} style={{ animationDelay: `${i * 0.08}s` }}>
              <Icon /><h3>{title}</h3><p>{text}</p>
              <Link to="/contact">Learn More <FaArrowRight /></Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Stats */}
      <section className="stats">
        <header><h2>Design <em>Track Record</em></h2></header>
        <ul>
          <li><strong>15+</strong><span>Projects</span></li>
          <li><strong>10+</strong><span>RTL Designs</span></li>
          <li><strong>8+</strong><span>Layouts</span></li>
          <li><strong>5+</strong><span>Clients</span></li>
        </ul>
      </section>

      {/* Highlights */}
      <section className="highlights">
        <header><h2>Why Choose <em>Us</em></h2></header>
        <ul>
          {HIGHLIGHTS.map(({ icon: Icon, text }, i) => (
            <li key={i} style={{ animationDelay: `${i * 0.08}s` }}><Icon /><span>{text}</span></li>
          ))}
        </ul>
      </section>

      {/* Company Info */}
      <section className="company">
        <ul>
          <li><strong>2025</strong><span>Founded</span></li>
          <li><strong>2+</strong><span>Years Experience</span></li>
          <li><strong>&lt;10</strong><span>Team Members</span></li>
          <li><strong>100%</strong><span>Client Satisfaction</span></li>
        </ul>
      </section>

      {/* CTA */}
      <section className="cta">
        <article>
          <FaUsers />
          <h2>Ready to Design Your Next IC?</h2>
          <p>Partner with us for your semiconductor design journey from RTL to GDSII</p>
          <Link to="/contact" className="btn-gold"><FaArrowRight /> Start Your Project</Link>
        </article>
      </section>
    </main>
  );
};

/* Video Background - Fixed Autoplay */
function VideoPlayer() {
  const [show, setShow] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const connection = navigator.connection || {};
    const saveData = connection.saveData;
    const effectiveType = connection.effectiveType || '';
    const large = window.innerWidth >= 768;
    // Allow video on mobile when the user is not on save-data or a very slow connection
    const allowOnMobile = !saveData && effectiveType !== '2g';
    if (!reduced && (large || allowOnMobile)) setShow(true);
  }, []);

  useEffect(() => {
    if (!show) return;
    const heroEl = document.querySelector('.hero');
    if (!heroEl) return;

    const observer = new IntersectionObserver(
      ([e]) => {
        if (ref.current) ref.current.dataset.visible = e.isIntersecting ? 'true' : 'false';
      },
      { threshold: 0.1 }
    );
    observer.observe(heroEl);
    return () => observer.disconnect();
  }, [show]);

  if (!show) return null;

  return (
    <figure ref={ref} className="video-wrap" data-visible="true" aria-hidden="true">
      <iframe
        src="https://www.youtube.com/embed/140DRUn7r1E?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=140DRUn7r1E&enablejsapi=1&origin=https://algosciencelab.com"
        title="Background"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="eager"
      />
    </figure>
  );
}

export default Home;
