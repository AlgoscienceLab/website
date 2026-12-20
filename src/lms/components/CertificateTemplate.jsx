import React from 'react';

// Minimalist Illustrator-style Ivory & Antique Gold Certificate
const CertificateTemplate = ({
  certificateNo = 'ASL-VLSI-2026-0001',
  studentName = 'Student Name',
  courseTitle = 'VLSI Engineering Course',
  courseTrack = '',
  courseLevel = '',
  courseCode = '',
  courseDuration = '',
  instructorName = '',
  issuedAt = new Date().toISOString(),
  academyName = 'Algo Science Lab',
  signatoryName = 'Md. Shahrear Hossain',
  signatoryTitle = 'Founder & CEO, Algo Science Lab',
  quizAvg = null,
}) => {
  const formattedDate = issuedAt
    ? new Date(issuedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  // Clean inline metadata items separated by middots (no cluttered UI pills)
  const metaItems = [
    courseTrack && `Track: ${courseTrack}`,
    courseLevel && `Level: ${courseLevel}`,
    courseCode && `Code: ${courseCode}`,
    courseDuration && `Duration: ${courseDuration}`,
    instructorName && `Instructor: ${instructorName}`,
    quizAvg !== null && `Score: ${quizAvg}%`,
  ].filter(Boolean);

  return (
    <div className="asl-cert-outer" id="asl-printable-certificate">
      <div className="asl-min-cert">
        {/* Crisp Illustrator Double-Line Gold Frame SVG */}
        <svg
          className="asl-min-frame-svg"
          viewBox="0 0 1120 792"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="minGoldLine" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d4af37" />
              <stop offset="50%" stopColor="#b08a1e" />
              <stop offset="100%" stopColor="#d4af37" />
            </linearGradient>
          </defs>

          {/* Subtle warm white paper */}
          <rect width="1120" height="792" fill="#fdfcf9" />

          {/* Outer Frame */}
          <rect
            x="28"
            y="28"
            width="1064"
            height="736"
            fill="none"
            stroke="url(#minGoldLine)"
            strokeWidth="2.5"
          />
          {/* Inner Hairline Frame */}
          <rect
            x="40"
            y="40"
            width="1040"
            height="712"
            fill="none"
            stroke="#c9a84c"
            strokeWidth="0.9"
          />

          {/* Classic Minimal Corner Squares */}
          <g fill="none" stroke="#b8941f" strokeWidth="1.2">
            <rect x="28" y="28" width="18" height="18" />
            <rect x="1074" y="28" width="18" height="18" />
            <rect x="28" y="746" width="18" height="18" />
            <rect x="1074" y="746" width="18" height="18" />
          </g>
          <g fill="#c9a84c">
            <rect x="33" y="33" width="8" height="8" />
            <rect x="1079" y="33" width="8" height="8" />
            <rect x="33" y="751" width="8" height="8" />
            <rect x="1079" y="751" width="8" height="8" />
          </g>
        </svg>

        {/* Inner Content with Generous Whitespace */}
        <div className="asl-min-inner">
          {/* Official Algo Science Lab Logo from public/favicon.svg */}
          <div className="asl-min-brand">
            <svg
              width="66"
              height="66"
              viewBox="0 0 512 512"
              aria-label="Algo Science Lab Official Logo"
            >
              <defs>
                <linearGradient id="aslLogoGold" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#e2bf4c" />
                  <stop offset="55%" stopColor="#c49b24" />
                  <stop offset="100%" stopColor="#9c7813" />
                </linearGradient>
              </defs>
              {/* Radiant Star */}
              <g transform="translate(256, 98)">
                <circle r="11" fill="#c49b24" />
                <path
                  d="M 0,-42 L 0,42 M -42,0 L 42,0 M -28,-28 L 28,28 M -28,28 L 28,-28"
                  stroke="url(#aslLogoGold)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </g>
              {/* Outer Triangle */}
              <path d="M 256 142 L 100 452 L 412 452 Z" fill="url(#aslLogoGold)" />
              {/* Inner Cut-out matching ivory paper */}
              <path d="M 256 242 L 160 392 L 352 392 Z" fill="#fdfcf9" />
              {/* Small Bottom Triangle */}
              <path d="M 256 332 L 200 412 L 312 412 Z" fill="url(#aslLogoGold)" />
            </svg>
            <div className="asl-min-org">{academyName.toUpperCase()}</div>
            <div className="asl-min-org-sub">SEMICONDUCTOR &amp; VLSI ENGINEERING</div>
          </div>

          {/* Main Certificate Title */}
          <div className="asl-min-title-group">
            <h1 className="asl-min-title">Certificate of Completion</h1>
            <div className="asl-min-rule" />
          </div>

          {/* Recipient */}
          <div className="asl-min-body">
            <div className="asl-min-lead">This is to certify that</div>
            <div className="asl-min-recipient">{studentName}</div>
            <div className="asl-min-statement">
              has successfully completed <strong>100%</strong> of the curriculum, practical labs,
              and assessments required for the course
            </div>
            <div className="asl-min-course">{courseTitle}</div>
            {metaItems.length > 0 && (
              <div className="asl-min-meta">{metaItems.join('   ·   ')}</div>
            )}
          </div>

          {/* Clean Footer: ID / Minimal Seal / Signature */}
          <div className="asl-min-footer">
            <div className="asl-min-foot-col left">
              <div className="asl-min-meta-label">CERTIFICATE ID</div>
              <div className="asl-min-meta-val mono">{certificateNo}</div>
              <div className="asl-min-meta-label" style={{ marginTop: 12 }}>DATE OF ISSUE</div>
              <div className="asl-min-meta-val">{formattedDate}</div>
            </div>

            {/* Minimalist Line-Art Gold Seal */}
            <div className="asl-min-seal">
              <svg width="92" height="92" viewBox="0 0 100 100" aria-label="Official Seal">
                <circle cx="50" cy="50" r="45" fill="none" stroke="#c49b24" strokeWidth="1.4" />
                <circle cx="50" cy="50" r="39" fill="none" stroke="#c49b24" strokeWidth="0.8" strokeDasharray="2.5 2.5" />
                <circle cx="50" cy="50" r="31" fill="none" stroke="#c49b24" strokeWidth="1" />
                <text
                  x="50"
                  y="46"
                  textAnchor="middle"
                  fill="#9c7813"
                  fontSize="8"
                  fontFamily="Times New Roman, serif"
                  fontWeight="700"
                  letterSpacing="1.6"
                >
                  VERIFIED
                </text>
                <text
                  x="50"
                  y="59"
                  textAnchor="middle"
                  fill="#1a1d24"
                  fontSize="11"
                  fontFamily="Times New Roman, serif"
                  fontWeight="700"
                  letterSpacing="1"
                >
                  ASL
                </text>
              </svg>
            </div>

            <div className="asl-min-foot-col right">
              <div className="asl-min-sig-script">{signatoryName}</div>
              <div className="asl-min-sig-rule" />
              <div className="asl-min-sig-name">{signatoryName}</div>
              <div className="asl-min-sig-title">{signatoryTitle}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CertificateTemplate;
