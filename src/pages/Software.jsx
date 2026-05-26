import React, { useEffect, useState } from 'react';
import { FaDownload, FaWindows, FaInfoCircle, FaCog, FaMicrochip, FaPlay, FaChevronLeft, FaChevronRight, FaStar, FaCheckCircle, FaRocket, FaLayerGroup, FaPhone, FaSpinner, FaLock, FaApple, FaLinux, FaGlobe, FaCalendarAlt, FaTag, FaDollarSign, FaCrown, FaShoppingCart } from 'react-icons/fa';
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
      version: '4.0.0',
      size: '115 MB',
      // primary image (kept for backward compatibility)
      image: '/Resources/analogstudioimage/capture_251210_124322.png',
      // gallery screenshots (visible in the Software page gallery)
      screenshots: [
        '/Resources/analogstudioimage/capture_251210_123933.png',
        '/Resources/analogstudioimage/capture_251210_124027.png',
        '/Resources/analogstudioimage/capture_251210_124055.png',
        '/Resources/analogstudioimage/capture_251210_124108.png',
        '/Resources/analogstudioimage/capture_251210_124152.png',
        '/Resources/analogstudioimage/capture_251210_124217.png',
        '/Resources/analogstudioimage/capture_251210_124245.png',
        '/Resources/analogstudioimage/capture_251210_124301.png',
        '/Resources/analogstudioimage/capture_251210_124322.png',
        '/Resources/analogstudioimage/capture_251210_124230.png'
      ],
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
      webVersion: {
        platform: 'Web',
        icon: 'FaGlobe',
        url: 'https://analogstudio.vercel.app/',
        fileSize: 'Online',
        fileName: 'Try Online'
      },
      releases: [
        {
          version: '4.0.0',
          date: 'May 2026',
          isLatest: true,
          isPaid: true,
          price: '$10 USD',
          polarCheckoutUrl: 'https://buy.polar.sh/polar_cl_bCxYk6SGSLiys2Cd8JkncyKyOzwCTFFxRCPjp44kgOY',
          changes: [
            'Super Awesome edition with premium features',
            'Revolutionary simulation engine upgrade',
            'Advanced PDK library expansion',
            'AI-powered circuit optimization',
            'Real-time multi-user collaboration',
            'Next-gen waveform analysis'
          ],
          downloads: []
        },
        {
          version: '3.0.0',
          date: 'February 2026',
          isLatest: false,
          changes: [
            'Enhanced simulation engine',
            'New component library',
            'Performance improvements',
            'Bug fixes and stability'
          ],
          downloads: [
            {
              platform: 'Windows',
              icon: 'FaWindows',
              url: 'https://github.com/algoscienceacademy/AlgoSciencelabsoftware/releases/download/newversion3/AnalogStudio-Setup-3.0.0.exe',
              fileSize: '120 MB',
              fileName: 'AnalogStudio-Setup-3.0.0.exe'
            },
            {
              platform: 'macOS',
              icon: 'FaApple',
              url: 'https://github.com/algoscienceacademy/AlgoSciencelabsoftware/releases/download/newversion3/AnalogStudio-3.0.0.dmg',
              fileSize: '115 MB',
              fileName: 'AnalogStudio-3.0.0.dmg'
            },
            {
              platform: 'Linux',
              icon: 'FaLinux',
              url: 'https://github.com/algoscienceacademy/AlgoSciencelabsoftware/releases/download/newversion3/analogstudiopro_3.0.0_amd64.deb',
              fileSize: '110 MB',
              fileName: 'analogstudiopro_3.0.0_amd64.deb'
            },
            {
              platform: 'Microsoft Store',
              icon: 'FaWindows',
              url: 'https://apps.microsoft.com/detail/9pg75l35jlmn?ocid=webpdpshare',
              fileSize: 'Store',
              fileName: 'AnalogStudio (Windows)'
            }
          ]
        },
        {
          version: '2.0.0',
          date: 'December 2025',
          isLatest: false,
          changes: [
            'Initial stable release',
            'SPICE simulation support',
            'PDK component libraries',
            'Cross-platform support'
          ],
          downloads: [
            {
              platform: 'Windows',
              icon: 'FaWindows',
              url: 'https://github.com/algoscienceacademy/AlgoSciencelabsoftware/releases/download/software/AnalogStudio-Setup-2.0.0.exe',
              fileSize: '120 MB',
              fileName: 'AnalogStudio-Setup-2.0.0.exe'
            },
            {
              platform: 'macOS',
              icon: 'FaApple',
              url: 'https://github.com/algoscienceacademy/AlgoSciencelabsoftware/releases/download/software/AnalogStudio-2.0.0.dmg',
              fileSize: '115 MB',
              fileName: 'AnalogStudio-2.0.0.dmg'
            },
            {
              platform: 'macOS Universal',
              icon: 'FaApple',
              url: 'https://github.com/algoscienceacademy/AlgoSciencelabsoftware/releases/download/software/AnalogStudio-2.0.0-universal.dmg',
              fileSize: '115 MB',
              fileName: 'AnalogStudio-2.0.0-universal.dmg'
            },
            {
              platform: 'Linux',
              icon: 'FaLinux',
              url: 'https://github.com/algoscienceacademy/AlgoSciencelabsoftware/releases/download/software/analogstudiopro_2.0.0_amd64.deb',
              fileSize: '110 MB',
              fileName: 'analogstudiopro_2.0.0_amd64.deb'
            }
          ]
        }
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

  // gallery state for product screenshots
  const [selectedScreenshot, setSelectedScreenshot] = useState(0);

  useEffect(() => {
    setSelectedScreenshot(0);
  }, [activeProduct]);

  const nextScreenshot = () => {
    const ss = currentProduct.screenshots || [currentProduct.image];
    setSelectedScreenshot((prev) => (prev + 1) % ss.length);
  };

  const prevScreenshot = () => {
    const ss = currentProduct.screenshots || [currentProduct.image];
    setSelectedScreenshot((prev) => (prev - 1 + ss.length) % ss.length);
  };

  // Modal and verification state for payment/passcode flow
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showProcessing, setShowProcessing] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [transactionError, setTransactionError] = useState('');
  const PAYMENT_CONTACT_DISPLAY = '+01813548996'; // shown in first popup
  const PAYMENT_AMOUNT = '100 BDT';
  const CONNECT_APP_NUMBER = '+8801859492439'; // number to connect the pass
  const PASSCODE = '52043123';

  const handleDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  };

  // Start the custom payment/pass flow for protected downloads
  const startPaymentFlow = (product) => {
    // Only protect AnalogStudio in this flow
    if (product && product.name === 'AnalogStudio') {
      setPassInput('');
      setPassError('');
      setTransactionId('');
      setTransactionError('');
      setShowPaymentModal(true);
    } else if (product && product.downloadUrl) {
      handleDownload(product.downloadUrl, `${product.name}.exe`);
    }
  };

  const handleTransition = () => {
    // Validate that a transaction ID was provided
    if (!transactionId || transactionId.trim() === '') {
      setTransactionError('Please enter the transaction ID you received after payment.');
      return;
    }
    setTransactionError('');
    setShowProcessing(true);
    // simulate processing/transition for 2 seconds
    setTimeout(() => {
      setShowProcessing(false);
      setShowPaymentModal(false);
      setShowPassModal(true);
    }, 2000);
  }; 

  const verifyPassAndDownload = (product) => {
    if (passInput === PASSCODE) {
      setPassError('');
      setShowPassModal(false);
      // perform the download
      if (product && product.downloadUrl) {
        handleDownload(product.downloadUrl, `${product.name}.exe`);
      }
    } else {
      setPassError('Incorrect passcode. Please try again.');
    }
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
              {currentProduct.releases ? (
                <div className="download-card-centered">
                  <h2 className="product-name-centered">{currentProduct.name}</h2>
                  <p className="product-tagline-centered">{currentProduct.tagline}</p>
                  
                  {/* Web Version Button */}
                  {currentProduct.webVersion && (
                    <a
                      href={currentProduct.webVersion.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="web-version-btn"
                    >
                      <FaGlobe className="web-icon" />
                      <span>Try Online Version</span>
                      <FaRocket className="rocket-icon" />
                    </a>
                  )}

                  <div className="download-divider"></div>
                  <h3 className="download-title-centered">VERSION HISTORY</h3>
                  
                  {/* Release Timeline */}
                  <div className="release-timeline">
                    {currentProduct.releases.map((release, releaseIndex) => (
                      <div key={release.version} className={`release-item ${release.isLatest ? 'latest' : ''}`}>
                        <div className="timeline-connector">
                          <div className="timeline-dot"></div>
                          {releaseIndex < currentProduct.releases.length - 1 && <div className="timeline-line"></div>}
                        </div>
                        
                        <div className="release-content">
                          <div className="release-header">
                            <div className="version-info">
                              <span className="version-number">v{release.version}</span>
                              {release.isLatest && <span className="latest-badge">LATEST</span>}
                            </div>
                            <div className="release-date">
                              <FaCalendarAlt />
                              <span>{release.date}</span>
                            </div>
                          </div>
                          
                          <div className="release-changes">
                            {release.changes.map((change, idx) => (
                              <div key={idx} className="change-item">
                                <FaCheckCircle className="change-icon" />
                                <span>{change}</span>
                              </div>
                            ))}
                          </div>
                          
                          {/* Polar Purchase Card for paid releases */}
                          {release.isPaid && (
                            <div className="polar-purchase-card">
                              <div className="purchase-card-header">
                                <div className="purchase-badge">
                                  <FaCrown className="crown-icon" />
                                  <span>SUPER AWESOME EDITION</span>
                                </div>
                                <div className="purchase-price">
                                  <span className="price-amount">{release.price}</span>
                                  <span className="price-label">One-time purchase</span>
                                </div>
                              </div>
                              <div className="purchase-card-body">
                                <p className="purchase-description">
                                  Get the latest AnalogStudio 4 with all premium features. Secure checkout via Polar payment gateway.
                                </p>
                                <a
                                  href={release.polarCheckoutUrl}
                                  data-polar-checkout
                                  data-polar-checkout-theme="dark"
                                  className="polar-buy-btn"
                                >
                                  <FaShoppingCart className="buy-icon" />
                                  <span>Purchase Now — {release.price}</span>
                                  <FaRocket className="rocket-icon" />
                                </a>
                              </div>
                            </div>
                          )}

                          {/* Regular download buttons for free releases */}
                          {release.downloads && release.downloads.length > 0 && (
                          <div className="release-downloads">
                            {release.downloads.map((download, index) => (
                              <a
                                key={index}
                                href={download.url}
                                download={download.fileName}
                                className="platform-download-btn-centered"
                                title={`Download for ${download.platform}`}
                              >
                                {download.icon === 'FaWindows' && <FaWindows className="platform-icon" />}
                                {download.icon === 'FaApple' && <FaApple className="platform-icon" />}
                                {download.icon === 'FaLinux' && <FaLinux className="platform-icon" />}
                                <div className="platform-info-centered">
                                  <span className="platform-name-centered">{download.platform}</span>
                                  <span className="platform-size-centered">{download.fileSize}</span>
                                </div>
                                <FaDownload className="download-icon-centered" />
                              </a>
                            ))}
                          </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="product-title-section">
                    <div className="product-badge">
                      <FaWindows /> Windows Application
                      <span className="version-badge">v{currentProduct.version}</span>
                    </div>
                    <h2 className="product-name">{currentProduct.name}</h2>
                    <p className="product-tagline">{currentProduct.tagline}</p>
                  </div>
                  <div className="product-actions">
                    {currentProduct.name === 'AnalogStudio' ? (
                      <button
                        className="btn-gold download-btn"
                        onClick={() => startPaymentFlow(currentProduct)}
                      >
                        <FaDownload /> Buy ({PAYMENT_AMOUNT})
                      </button>
                    ) : (
                      <a 
                        href={currentProduct.downloadUrl}
                        download
                        className="btn-gold download-btn"
                      >
                        <FaDownload /> Download ({currentProduct.size})
                      </a>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Product Content Grid */}
            <div className="product-content-grid">
              {/* Screenshot Section */}
              <div className="screenshot-section">
                <div className="screenshot-container">
                  <div className="screenshot-glow"></div>
                  <div className="screenshot-frame">
                    <button className="arrow-btn prev" onClick={(e) => { e.stopPropagation(); prevScreenshot(); }} aria-label="Previous screenshot">‹</button>
                    <img 
                      src={(currentProduct.screenshots && currentProduct.screenshots[selectedScreenshot]) || currentProduct.image}
                      alt={`${currentProduct.name} Screenshot`}
                      className="product-screenshot"
                      onClick={() => {
                        const url = (currentProduct.screenshots && currentProduct.screenshots[selectedScreenshot]) || currentProduct.image;
                        window.open(url, '_blank');
                      }}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <button className="arrow-btn next" onClick={(e) => { e.stopPropagation(); nextScreenshot(); }} aria-label="Next screenshot">›</button>
                    <div className="screenshot-placeholder" style={{ display: 'none' }}>
                      <FaCog className="placeholder-icon rotating" />
                      <span>{currentProduct.name}</span>
                    </div>
                    <div className="screenshot-overlay">
                      <FaPlay className="play-icon" />
                    </div>
                  </div>
                  {(currentProduct.screenshots && currentProduct.screenshots.length > 0) && (
                    <div className="screenshot-thumbs">
                      {(currentProduct.screenshots || [currentProduct.image]).map((src, idx) => (
                        <button key={src} className={`thumb ${selectedScreenshot === idx ? 'active' : ''}`} onClick={() => setSelectedScreenshot(idx)}>
                          <img src={src} alt={`thumb-${idx}`} />
                        </button>
                      ))}
                    </div>
                  )}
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

      {/* Payment / Passcode Modals */}
      {showPaymentModal && (
        <div className="modal-backdrop" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><FaPhone /> bKash Payment</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="modal-note">Send payment of <strong>{PAYMENT_AMOUNT}</strong> to <span className="phone-number">{PAYMENT_CONTACT_DISPLAY}</span></p>
              <p className="modal-small">After you send the payment, enter the transaction ID below and press <strong>Verify Transaction</strong> to continue.</p>
              <label className="modal-label">Transaction ID</label>
              <input
                type="text"
                className="modal-input"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="e.g. TXN123456789"
              />
              {transactionError && <div className="modal-error">{transactionError}</div>}
              <div className="modal-actions">
                <button className="btn-outline-gold" onClick={() => setShowPaymentModal(false)}>Cancel</button>
                <button className="btn-gold" onClick={handleTransition}><FaSpinner className="spin-icon" /> Verify Transaction</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showProcessing && (
        <div className="modal-backdrop processing" onClick={() => {}}>
          <div className="modal processing-modal">
            <div className="modal-body processing-body">
              <FaSpinner className="big-spinner" />
              <p>Processing… please wait</p>
            </div>
          </div>
        </div>
      )}

      {showPassModal && (
        <div className="modal-backdrop" onClick={() => setShowPassModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><FaLock /> Enter Passcode</h3>
              <button className="modal-close" onClick={() => setShowPassModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>Please connect via WhatsApp to <strong>{CONNECT_APP_NUMBER}</strong> to request pass activation.</p>
              <label className="modal-label">Passcode</label>
              <input
                type="password"
                className="modal-input"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="Enter passcode"
              />
              {passError && <div className="modal-error">{passError}</div>}
              <div className="modal-actions">
                <button className="btn-outline-gold" onClick={() => setShowPassModal(false)}>Cancel</button>
                <button className="btn-gold" onClick={() => verifyPassAndDownload(currentProduct)}>Verify & Download</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Software;
