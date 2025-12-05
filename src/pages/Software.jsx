import React, { useEffect, useState } from 'react';
import { FaDownload, FaWindows, FaInfoCircle, FaCog, FaMicrochip, FaPlay, FaChevronLeft, FaChevronRight, FaStar, FaCheckCircle, FaRocket, FaLayerGroup } from 'react-icons/fa';
import './Software.css';

const Software = () => {
  const [activeProduct, setActiveProduct] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const softwareProducts = [
    {
      id: 1,
      name: 'AnalogStudio',
      tagline: 'Professional Schematic Editor',
      version: '1.0.0',
      size: '115 MB',
      image: '/Resources/images/image1.png',
      description: 'Professional-grade analog and mixed-signal schematic capture tool with integrated SPICE simulation. Design, simulate, and verify analog circuits with an intuitive interface powered by ngspice.',
      highlights: [
        'Intuitive schematic capture',
        'Built-in ngspice simulation',
        'Real-time waveform analysis',
        'PDK support (gpdk180)'
      ],
      features: [
        'Component Library Browser with categorized parts',
        'Standard & PDK component libraries (gpdk180)',
        'Transient, DC, and AC simulation analysis',
        'Real-time waveform viewer with multi-signal display',
        'Grid-based schematic design with snap functionality',
        'Wire routing and auto-connection',
        'Component properties editor',
        'SPICE netlist export capability'
      ],
      requirements: [
        'Windows 10 or later (64-bit)',
        '8 GB RAM minimum (16GB recommended)',
        '1 GB available disk space',
        'ngspice installation (auto-detected)',
        'OpenGL 3.0 compatible graphics'
      ],
      downloadUrl: 'https://github.com/AlgoscienceLab/website/releases/download/version_1.0.0/AnalogStudio-Setup-1.0.0.exe',
      color: '#d4af37'
    },
    {
      id: 2,
      name: 'AWave Viewer',
      tagline: 'RTL Waveform Analysis Tool',
      version: '2.0.1',
      size: '45 MB',
      image: '/Resources/images/awave-screenshot.png',
      description: 'RTL waveform viewer and verification tool designed for digital design debugging. Visualize and analyze simulation waveforms from RTL code verification and testing.',
      highlights: [
        'VCD/FSDB file support',
        'Multi-signal comparison',
        'Time measurements',
        'Signal filtering'
      ],
      features: [
        'RTL waveform visualization',
        'VCD/FSDB file format support',
        'Multi-signal comparison',
        'Time cursor and measurements',
        'Signal search and filtering',
        'Waveform export capabilities'
      ],
      requirements: [
        'Windows 7 or later',
        '4 GB RAM minimum (8GB recommended)',
        '500 MB available disk space',
        'Compatible with RTL simulators'
      ],
      downloadUrl: 'https://github.com/AlgoscienceLab/website/releases/download/version_1.0.0/AWaveViewer_Professional_Setup.exe',
      color: '#ffd700'
    }
  ];

  const currentProduct = softwareProducts[activeProduct];

  const handleDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  };

  const nextProduct = () => {
    setActiveProduct((prev) => (prev + 1) % softwareProducts.length);
  };

  const prevProduct = () => {
    setActiveProduct((prev) => (prev - 1 + softwareProducts.length) % softwareProducts.length);
  };

  return (
    <div className="software">
      {/* Hero Section */}
      <section className="software-hero">
        <div className="hero-particles">
          {[...Array(20)].map((_, i) => (
            <span key={i} className="particle" style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${10 + Math.random() * 10}s`
            }}></span>
          ))}
        </div>
        <div className="container">
          <div className="software-hero-content fade-in-up">
            <div className="hero-badge">
              <FaRocket /> Professional Design Tools
            </div>
            <h1 className="software-title">
              Our <span className="gold-text">Software</span> Suite
            </h1>
            <p className="software-subtitle">
              Industry-grade EDA tools for analog and digital design
            </p>
          </div>
        </div>
      </section>

      {/* Product Showcase */}
      <section className="product-showcase">
        <div className="container">
          {/* Product Navigation */}
          <div className="product-nav">
            {softwareProducts.map((product, index) => (
              <button
                key={product.id}
                className={`product-nav-btn ${activeProduct === index ? 'active' : ''}`}
                onClick={() => setActiveProduct(index)}
              >
                <span className="nav-icon">
                  {index === 0 ? <FaMicrochip /> : <FaLayerGroup />}
                </span>
                <span className="nav-text">{product.name}</span>
              </button>
            ))}
          </div>

          {/* Main Product Display */}
          <div className="product-display glass fade-in-up">
            {/* Product Header */}
            <div className="product-header">
              <div className="product-title-section">
                <div className="product-badge">
                  <FaWindows /> Windows Application
                  <span className="version-badge">v{currentProduct.version}</span>
                </div>
                <h2 className="product-name">{currentProduct.name}</h2>
                <p className="product-tagline">{currentProduct.tagline}</p>
              </div>
              <div className="product-actions">
                <a 
                  href={currentProduct.downloadUrl}
                  download
                  className="btn-gold download-btn"
                >
                  <FaDownload /> Download ({currentProduct.size})
                </a>
              </div>
            </div>

            {/* Product Content Grid */}
            <div className="product-content-grid">
              {/* Screenshot Section */}
              <div className="screenshot-section">
                <div className="screenshot-container">
                  <div className="screenshot-glow"></div>
                  <div className="screenshot-frame">
                    <img 
                      src={currentProduct.image}
                      alt={`${currentProduct.name} Screenshot`}
                      className="product-screenshot"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="screenshot-placeholder" style={{ display: 'none' }}>
                      <FaCog className="placeholder-icon rotating" />
                      <span>{currentProduct.name}</span>
                    </div>
                    <div className="screenshot-overlay">
                      <FaPlay className="play-icon" />
                    </div>
                  </div>
                  <div className="screenshot-corners">
                    <span className="corner corner-tl"></span>
                    <span className="corner corner-tr"></span>
                    <span className="corner corner-bl"></span>
                    <span className="corner corner-br"></span>
                  </div>
                </div>
              </div>

              {/* Info Section */}
              <div className="info-section">
                <p className="product-description">{currentProduct.description}</p>
                
                {/* Highlights */}
                <div className="highlights-grid">
                  {currentProduct.highlights.map((highlight, index) => (
                    <div key={index} className="highlight-item">
                      <FaStar className="highlight-icon" />
                      <span>{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Features & Requirements Cards */}
          <div className="features-requirements-grid">
            <div className="info-card glass fade-in-up">
              <div className="card-header">
                <div className="card-icon-wrapper">
                  <FaInfoCircle />
                </div>
                <h3>Key Features</h3>
              </div>
              <ul className="info-list">
                {currentProduct.features.map((feature, index) => (
                  <li key={index} className="info-item">
                    <FaCheckCircle className="check-icon" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="info-card glass fade-in-up" style={{ animationDelay: '0.1s' }}>
              <div className="card-header">
                <div className="card-icon-wrapper">
                  <FaCog />
                </div>
                <h3>System Requirements</h3>
              </div>
              <ul className="info-list">
                {currentProduct.requirements.map((requirement, index) => (
                  <li key={index} className="info-item">
                    <FaCheckCircle className="check-icon" />
                    <span>{requirement}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Documentation Section */}
      <section className="documentation-section">
        <div className="container">
          <div className="documentation-card glass fade-in-up">
            <h2 className="section-title">
              Need More <span className="gold-text">Information?</span>
            </h2>
            <p className="documentation-text">
              Download our comprehensive documentation for detailed instructions on using our EDA tools,
              circuit design workflows, and tips for effective verification.
            </p>
            <a 
              href="/Resources/pdf/Algo Science Lab.pdf" 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn-outline-gold"
            >
              View Documentation
            </a>
          </div>
        </div>
      </section>

      {/* Support Section */}
      <section className="support-section">
        <div className="container">
          <div className="support-content glass fade-in-up">
            <h2>Need Help?</h2>
            <p>Our support team is here to assist you with tool installation, simulation setup, and technical troubleshooting.</p>
            <div className="support-buttons">
              <a href="/contact" className="btn-gold">Contact Support</a>
              <button className="btn-outline-gold">View FAQ</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Software;
