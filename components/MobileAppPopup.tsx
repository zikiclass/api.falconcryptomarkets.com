"use client";

import { useEffect, useState } from "react";
import { Smartphone, Download, X, ShieldCheck, Zap } from "lucide-react";

export default function MobileAppPopup() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setVisible(false);
    }, 12000);

    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  const closePopup = () => setVisible(false);

  return (
    <div
      className="falcon-app-overlay"
      onClick={closePopup}
      role="presentation"
    >
      <div
        className="falcon-app-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="falcon-app-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="falcon-app-close"
          onClick={closePopup}
          aria-label="Close popup"
        >
          <X size={19} />
        </button>

        <div className="falcon-app-content">
          <div className="falcon-app-copy">
            <div className="falcon-app-label">
              <span className="falcon-app-label-dot" />
              FALCON MOBILE
            </div>

            <h2 id="falcon-app-title">
              Your trading world.
              <span> In your pocket.</span>
            </h2>

            <p className="falcon-app-description">
              Take Falcon Crypto Markets wherever you go. Stay connected to your
              portfolio, monitor your assets and access your account on the
              move.
            </p>

            <div className="falcon-app-benefits">
              <div>
                <Zap size={16} />
                <span>Stay connected on the go</span>
              </div>

              <div>
                <ShieldCheck size={16} />
                <span>Access your account securely</span>
              </div>

              <div>
                <Smartphone size={16} />
                <span>Designed for mobile convenience</span>
              </div>
            </div>

            <button className="falcon-app-download" onClick={closePopup}>
              <Download size={18} />
              Download app
            </button>

            <small className="falcon-app-note">
              Mobile app availability will be announced soon.
            </small>
          </div>

          <div className="falcon-app-visual">
            <div className="falcon-app-glow" />

            <div className="falcon-phone">
              <div className="falcon-phone-camera" />

              <div className="falcon-phone-brand">
                <span className="falcon-phone-logo">F</span>
                <span>FALCON</span>
              </div>

              <div className="falcon-phone-welcome">
                <small>YOUR PORTFOLIO</small>
                <strong>Everything in one place.</strong>
              </div>

              <div className="falcon-phone-balance">
                <small>Total Balance</small>
                <strong>••••••••</strong>
                <span>REAL ACCOUNT</span>
              </div>

              <div className="falcon-phone-chart">
                <svg viewBox="0 0 180 65" fill="none">
                  <path
                    d="M2 53 L23 42 L42 47 L60 25 L79 34 L98 14 L119 24 L139 9 L158 18 L178 3"
                    stroke="#9B68FF"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2 53 L23 42 L42 47 L60 25 L79 34 L98 14 L119 24 L139 9 L158 18 L178 3 L178 65 L2 65 Z"
                    fill="url(#falconGradient)"
                    opacity=".2"
                  />
                  <defs>
                    <linearGradient
                      id="falconGradient"
                      x1="90"
                      y1="3"
                      x2="90"
                      y2="65"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#9B68FF" />
                      <stop offset="1" stopColor="#9B68FF" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <div className="falcon-phone-assets">
                <div>
                  <i>₿</i>
                  <span>Bitcoin</span>
                  <b>BTC</b>
                </div>
                <div>
                  <i>◆</i>
                  <span>Ethereum</span>
                  <b>ETH</b>
                </div>
                <div>
                  <i>$</i>
                  <span>US Dollar</span>
                  <b>USD</b>
                </div>
              </div>

              <div className="falcon-phone-nav">
                <span>⌂</span>
                <span>◈</span>
                <span>↗</span>
                <span>◎</span>
              </div>
            </div>

            <div className="falcon-app-float">
              <span className="falcon-app-float-icon">
                <Zap size={17} />
              </span>
              <span>
                <strong>Falcon on the go</strong>
                <small>Your account, wherever you are</small>
              </span>
            </div>
          </div>
        </div>

        <div className="falcon-app-footer">
          <span>FALCON CRYPTO MARKETS</span>
          <span>TRADE SMARTER. STAY CONNECTED.</span>
        </div>
      </div>
    </div>
  );
}
