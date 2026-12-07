"use client";

import { useEffect, useState } from "react";
export type StoreMode = "NOPTRIX" | "MINUTES";

type SwitchHeaderProps = {
  activeMode?: StoreMode;
  onModeChange?: (mode: StoreMode) => void;
};

export default function SwitchHeader({
  activeMode,
  onModeChange,
}: SwitchHeaderProps) {
  const [internalActive, setInternalActive] = useState<StoreMode>("NOPTRIX");
  const active = activeMode ?? internalActive;

  const selectMode = (mode: StoreMode) => {
    if (activeMode === undefined) setInternalActive(mode);
    onModeChange?.(mode);
  };
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const handleScroll = () => setCompact(window.scrollY > 40);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`switch-header ${compact ? "compact" : ""}`}>
      <style>{`
        .switch-header {
          position: sticky;
          top: 0;
          z-index: 100;
          isolation: isolate;
          overflow: hidden;
          width: 100%;
          padding: 22px 16px;
          background: var(--background, #fff);
          border-bottom: 1px solid var(--border, #e5e7eb);
          box-shadow: 0 5px 25px rgba(15,23,42,.06);
          transition: padding .45s cubic-bezier(.22,1,.36,1),
                      box-shadow .35s ease;
        }

        .switch-header::before {
          content: "";
          position: absolute;
          z-index: -1;
          inset: -100%;
          background:
            radial-gradient(ellipse at 15% 35%, rgba(79,70,229,.18), transparent 30%),
            radial-gradient(ellipse at 78% 25%, rgba(14,165,233,.16), transparent 32%),
            radial-gradient(ellipse at 48% 85%, rgba(168,85,247,.14), transparent 35%);
          filter: blur(35px);
          animation: header-aurora 18s ease-in-out infinite alternate;
          pointer-events: none;
        }

        .switch-header-inner {
          display: flex;
          justify-content: center;
          width: 100%;
        }

        .switch-options {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          width: min(100%, 620px);
          transition: width .45s ease, gap .45s ease;
        }

        .switch-box {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-width: 0;
          min-height: 112px;
          padding: 16px 10px;
          overflow: hidden;
          border: 1px solid var(--border, #e5e7eb);
          border-radius: 20px;
          background: rgba(255,255,255,.55);
          color: var(--foreground, #111827);
          box-shadow: 0 7px 24px rgba(15,23,42,.07);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: min-height .45s ease,
                      padding .45s ease,
                      border-radius .45s ease,
                      background .35s ease,
                      color .35s ease,
                      box-shadow .35s ease,
                      transform .25s ease;
        }

        .switch-box::before {
          content: "";
          position: absolute;
          inset: -100%;
          background:
            radial-gradient(ellipse at 25% 45%, rgba(99,102,241,.3), transparent 35%),
            radial-gradient(ellipse at 75% 55%, rgba(14,165,233,.25), transparent 35%);
          filter: blur(15px);
          animation: box-aurora 9s ease-in-out infinite alternate;
          pointer-events: none;
        }

        .switch-box:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(15,23,42,.12);
        }

        .switch-box.active {
          color: var(--primary-foreground, #fff);
          background: var(--primary, #111827);
          border-color: var(--primary, #111827);
          box-shadow: 0 8px 25px rgba(15,23,42,.2);
        }

        .switch-box:active {
          transform: scale(.97);
        }

        .switch-box:focus-visible {
          outline: 3px solid var(--primary, #111827);
          outline-offset: 4px;
        }

        .switch-box-title {
          font-size: 19px;
          font-weight: 850;
          letter-spacing: .02em;
          line-height: 1.2;
        }

        .switch-header.compact

        .switch-header.compact .switch-box-title {
          font-size: 13px;
        }

        .switch-box-caption {
          position: relative;
          z-index: 2;
          font-size: 11px;
          font-weight: 600;
          opacity: .78;
        }

        /* Animated Minutes display */
        .minute-display {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .minute-number-window {
          height: 35px;
          overflow: hidden;
          line-height: 35px;
          font-size: 29px;
          font-weight: 900;
          font-variant-numeric: tabular-nums;
          letter-spacing: 2px;
        }

        .minute-number-track {
          display: flex;
          flex-direction: column;
          animation: minute-number-slide 6s cubic-bezier(.65,0,.35,1) infinite;
          transform-style: preserve-3d;
          will-change: transform;
        }

        .minute-number-track span {
          text-shadow:
            0 2px 0 rgba(255,255,255,.12),
            0 0 14px rgba(56,189,248,.28);
          letter-spacing: 3px;
        }

        .minute-number-window {
          position: relative;
          perspective: 500px;
          border-radius: 12px;
          min-width: 94px;
          padding: 0 13px;
          overflow: hidden;
          background:
            linear-gradient(145deg, rgba(56,189,248,.20), rgba(15,23,42,.08)),
            rgba(255,255,255,.06);
          border: 1px solid rgba(56,189,248,.42);
          box-shadow:
            0 7px 20px rgba(2,132,199,.13),
            inset 0 1px 0 rgba(255,255,255,.25),
            inset 0 -8px 18px rgba(14,165,233,.08);
          backdrop-filter: blur(12px);
        }

        .minute-number-window::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(255,255,255,.16),
            transparent 45%,
            rgba(56,189,248,.10)
          );
          pointer-events: none;
          z-index: 1;
        }

        .minute-number-window::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: linear-gradient(
            110deg,
            transparent 15%,
            rgba(255,255,255,.38) 48%,
            transparent 80%
          );
          background-size: 220% 100%;
          animation: minute-page-shine 3s ease-in-out infinite;
          pointer-events: none;
          z-index: 2;
        }

        .switch-box.active .minute-number-window {
          border-color: rgba(125,211,252,.75);
          box-shadow:
            0 0 24px rgba(14,165,233,.24),
            0 8px 24px rgba(2,132,199,.18),
            inset 0 1px 0 rgba(255,255,255,.3);
        }

        .minute-number-window::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: linear-gradient(
            110deg,
            transparent 20%,
            rgba(255,255,255,.3) 50%,
            transparent 80%
          );
          background-size: 220% 100%;
          animation: minute-page-shine 3s ease-in-out infinite;
          pointer-events: none;
        }

        .minute-number-track span {
          transition: opacity .3s ease;
        }

        .minute-number-track span {
          display: block;
          height: 35px;
          line-height: 35px;
          text-align: center;
        }

        .minute-label {
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 3px;
          color: #38bdf8;
          text-shadow: 0 0 12px rgba(56,189,248,.4);
          animation: minute-label-glow 2s ease-in-out infinite;
        }

        .switch-box.active .minute-label {
          color: #bae6fd;
        }

        .switch-header.compact {
          padding: 7px 12px;
          box-shadow: 0 5px 22px rgba(15,23,42,.12);
        }

        .switch-header.compact .switch-options {
          width: min(100%, 480px);
          gap: 8px;
        }

        .switch-header.compact .switch-box {
          min-height: 58px;
          padding: 5px 8px;
          border-radius: 13px;
          gap: 2px;
        }

        .switch-header.compact .switch-box-title {
          font-size: 13px;
        }

        .switch-header.compact .switch-box-caption {
          display: none;
        }

        .switch-header.compact .minute-number-window {
          height: 19px;
          line-height: 19px;
          font-size: 16px;
        }

        .switch-header.compact .minute-number-track span {
          height: 19px;
          line-height: 19px;
        }

        .switch-header.compact .minute-label {
          font-size: 7px;
          letter-spacing: 2px;
        }

        @keyframes minute-number-slide {
          0%, 25% {
            transform: translateY(0);
          }
          31%, 57% {
            transform: translateY(-35px);
          }
          63%, 89% {
            transform: translateY(-70px);
          }
          95%, 100% {
            transform: translateY(-105px);
          }
        }

        @keyframes minute-page-shine {
          0%, 100% { background-position: 120% 0; }
          50% { background-position: -120% 0; }
        }

        @keyframes minute-label-glow {
          0%, 100% { opacity: .7; }
          50% { opacity: 1; text-shadow: 0 0 10px rgba(56,189,248,.7); }
        }

        @keyframes box-aurora {
          0% { transform: translate(-5%,-4%) rotate(0deg) scale(1); }
          50% { transform: translate(5%,4%) rotate(8deg) scale(1.12); }
          100% { transform: translate(-3%,6%) rotate(-6deg) scale(1.05); }
        }

        @keyframes header-aurora {
          0% { transform: translate(-3%,-2%) rotate(0deg) scale(1); }
          100% { transform: translate(3%,5%) rotate(5deg) scale(1.08); }
        }


        /* Desktop switch header layout */
        @media (min-width: 1024px) {
          .switch-header {
            padding: 26px 32px;
          }

          .switch-header-inner {
            width: 100%;
            max-width: 1440px;
            margin: 0 auto;
            justify-content: center;
          }

          .switch-options {
            width: min(100%, 680px);
            gap: 22px;
          }

          .switch-box {
            min-height: 120px;
            border-radius: 24px;
          }

          .switch-box-title {
            font-size: 21px;
          }

          .switch-header.compact {
            padding: 8px 32px;
          }

          .switch-header.compact .switch-options {
            width: min(100%, 520px);
            gap: 12px;
          }

          .switch-header.compact .switch-box {
            min-height: 62px;
            border-radius: 16px;
          }
        }

        @media (max-width: 480px) {
          .switch-header { padding: 15px 10px; }
          .switch-options { gap: 9px; }
          .switch-box {
            min-height: 100px;
            padding: 12px 5px;
            border-radius: 16px;
          }
          .switch-box-title { font-size: 15px; }
          .switch-box-caption { font-size: 9px; }
          .minute-number-window,
          .minute-number-track span {
            height: 30px;
            line-height: 30px;
            font-size: 25px;
          }

          @keyframes minute-number-slide {
            0%, 28% { transform: translateY(0); }
            33%, 61% { transform: translateY(-30px); }
            66%, 94% { transform: translateY(-60px); }
            100% { transform: translateY(-90px); }
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .switch-header,
          .switch-box,
          .switch-box::before {
            transition: none !important;
            animation: none !important;
          }

          .minute-number-track {
            animation: none !important;
          }

          .minute-number-track span:not(:first-child) {
            display: none;
          }

          .minute-label,
          .minute-number-window::after {
            animation: none !important;
          }
        }

        /* Continuous right-to-left brand tagline */
        .switch-tagline {
          width: 100%;
          overflow: hidden;
          margin: 18px auto 2px;
          white-space: nowrap;
          pointer-events: none;
        }

        .switch-tagline span {
          display: inline-block;
          padding-left: 100%;
          font-size: clamp(12px, 1.5vw, 17px);
          font-weight: 800;
          letter-spacing: .22em;
          color: var(--foreground, #111827);
          text-shadow: 0 0 12px currentColor;
          animation: tagline-marquee 12s linear infinite;
          will-change: transform;
        }

        @keyframes tagline-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-100%); }
        }

        @media (max-width: 480px) {
          .switch-tagline { margin-top: 12px; }
          .switch-tagline span {
            font-size: 10px;
            letter-spacing: .12em;
            animation-duration: 10s;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .switch-tagline span {
            animation: none;
            padding-left: 0;
            transform: none;
          }
        }
        }


        /* Minimal premium tagline */
        .switch-tagline {
          position: relative;
          overflow: hidden;
          width: 100%;
          min-height: 25px;
          margin: 15px auto 0;
          text-align: center;
          white-space: nowrap;
        }

        .switch-tagline span {
          display: inline-block;
          padding-left: 100%;
          color: var(--foreground, #111827);
          font-size: clamp(12px, 1.5vw, 16px);
          font-weight: 700;
          letter-spacing: .16em;
          text-shadow: 0 0 8px rgba(56,189,248,.22);
          animation: tagline-marquee 14s linear infinite;
        }

        .switch-tagline-separator {
          position: relative;
          width: min(100%, 300px);
          height: 1px;
          margin: 10px auto 0;
          overflow: hidden;
          background: rgba(148,163,184,.2);
        }

        .switch-tagline-separator::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 25%;
          background: #38bdf8;
          box-shadow: 0 0 7px rgba(56,189,248,.5);
          animation: separator-sweep 4s ease-in-out infinite;
        }

        @keyframes tagline-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-100%); }
        }

        @keyframes separator-sweep {
          from { transform: translateX(-110%); }
          to { transform: translateX(430%); }
        }

        @media (max-width: 480px) {
          .switch-tagline { margin-top: 10px; }
          .switch-tagline span {
            font-size: 10px;
            letter-spacing: .1em;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .switch-tagline span,
          .switch-tagline-separator::after {
            animation: none !important;
          }
          .switch-tagline span {
            padding-left: 0;
          }
        }

          .switch-tagline span {
            background: none;
            color: var(--foreground, #111827);
            -webkit-text-fill-color: currentColor;
            transform: none;
          }
        }

      `}</style>

      <div className="switch-header-inner">
        <div className="switch-options">
          <button
            type="button"
            className={`switch-box ${active === "NOPTRIX" ? "active" : ""}`}
            aria-pressed={active === "NOPTRIX"}
            onClick={() => selectMode("NOPTRIX")}
          >
            <span className="switch-box-title">NOPTRIX</span>
            <span className="switch-box-caption">Everyday Shopping</span>
          </button>

          <button
            type="button"
            className={`switch-box ${active === "MINUTES" ? "active" : ""}`}
            aria-pressed={active === "MINUTES"}
            onClick={() => selectMode("MINUTES")}
          >
            <span className="switch-box-title">NOPTRIX</span>

            <span className="minute-display" aria-label="45, 55, 60 minutes">
              <span className="minute-number-window">
                <span className="minute-number-track">
                  <span>45</span>
                  <span>55</span>
                  <span>60</span>
                  <span>45</span>
                </span>
              </span>
              <span className="minute-label">MINUTE</span>
            </span>
          </button>
        </div>
      </div>

      <div className="switch-tagline">
        <span>Your Faith Is Our Confidence</span>
      </div>
      <div className="switch-tagline-separator" aria-hidden="true" />
    </header>
  );
}
