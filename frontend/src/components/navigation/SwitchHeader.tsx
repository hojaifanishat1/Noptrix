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
  const [internalActive, setInternalActive] =
    useState<StoreMode>("NOPTRIX");

  const [compact, setCompact] = useState(false);

  const active = activeMode ?? internalActive;

  const selectMode = (mode: StoreMode) => {
    if (activeMode === undefined) {
      setInternalActive(mode);
    }

    onModeChange?.(mode);
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;

      setCompact((current) => {
        if (!current && scrollY > 80) return true;
        if (current && scrollY < 30) return false;
        return current;
      });
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header className={`switch-header ${compact ? "compact" : ""}`}>
      <style>{`
        .switch-header {
          --minute-step: 35px;
          position: sticky;
          top: 0;
          z-index: 9999;
          isolation: isolate;
          overflow: hidden;
          width: 100%;
          padding: 22px 16px;
          background: var(--background, #fff) !important;
          background-color: var(--background, #fff) !important;
          border-bottom: 1px solid var(--border, #e5e7eb);
          box-shadow: 0 5px 25px rgba(15,23,42,.06);
          transition: padding .45s cubic-bezier(.22,1,.36,1),
                      box-shadow .35s ease;
        }

        .switch-header::before {
          content: "";
          position: absolute;
          z-index: 0;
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
          position: relative;
          z-index: 1;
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
          transition:
            min-height .45s ease,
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
          position: relative;
          z-index: 2;
          font-size: 19px;
          font-weight: 850;
          letter-spacing: .02em;
          line-height: 1.2;
        }

        .switch-box-caption {
          position: relative;
          z-index: 2;
          font-size: 11px;
          font-weight: 600;
          opacity: .78;
        }

        .minute-display {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .minute-number-window {
          position: relative;
          height: var(--minute-step);
          min-width: 94px;
          padding: 0 13px;
          overflow: hidden;
          border: 1px solid rgba(56,189,248,.42);
          border-radius: 12px;
          background:
            linear-gradient(145deg, rgba(56,189,248,.20), rgba(15,23,42,.08)),
            rgba(255,255,255,.06);
          box-shadow:
            0 7px 20px rgba(2,132,199,.13),
            inset 0 1px 0 rgba(255,255,255,.25),
            inset 0 -8px 18px rgba(14,165,233,.08);
          backdrop-filter: blur(12px);
        }

        .minute-number-window::before {
          content: "";
          position: absolute;
          z-index: 1;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(255,255,255,.16),
            transparent 45%,
            rgba(56,189,248,.10)
          );
          pointer-events: none;
        }

        .minute-number-window::after {
          content: "";
          position: absolute;
          z-index: 2;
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

        .switch-box.active .minute-number-window {
          border-color: rgba(125,211,252,.75);
          box-shadow:
            0 0 24px rgba(14,165,233,.24),
            0 8px 24px rgba(2,132,199,.18),
            inset 0 1px 0 rgba(255,255,255,.3);
        }

        .minute-number-track {
          display: flex;
          flex-direction: column;
          animation: minute-number-slide 6s cubic-bezier(.65,0,.35,1) infinite;
          transform-style: preserve-3d;
          will-change: transform;
        }

        .minute-number-track span {
          display: block;
          height: var(--minute-step);
          line-height: var(--minute-step);
          text-align: center;
          font-size: 29px;
          font-weight: 900;
          font-variant-numeric: tabular-nums;
          letter-spacing: 3px;
          text-shadow:
            0 2px 0 rgba(255,255,255,.12),
            0 0 14px rgba(56,189,248,.28);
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

        .switch-tagline {
          position: relative;
          width: 100%;
          min-height: 25px;
          margin: 18px auto 0;
          overflow: hidden;
          text-align: center;
          white-space: nowrap;
          pointer-events: none;
        }

        .switch-tagline span {
          display: inline-block;
          padding-left: 100%;
          color: var(--foreground, #111827);
          font-size: clamp(12px, 1.5vw, 16px);
          font-weight: 800;
          letter-spacing: .16em;
          text-shadow: 0 0 8px rgba(56,189,248,.22);
          animation: tagline-marquee 14s linear infinite;
          will-change: transform;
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

        .switch-header.compact {
          --minute-step: 19px;
          padding: 5px 10px;
          box-shadow: 0 5px 22px rgba(15,23,42,.12);
        }

        .switch-header.compact .switch-options {
          width: min(100%, 480px);
          gap: 8px;
        }

        .switch-header.compact .switch-box {
          min-height: 46px;
          padding: 3px 8px;
          border-radius: 12px;
          gap: 2px;
        }

        .switch-header.compact .switch-box-title {
          font-size: 11px;
        }

        .switch-header.compact .switch-box-caption {
          display: none;
        }

        .switch-header.compact .minute-number-track span {
          font-size: 16px;
        }

        .switch-header.compact .minute-label {
          font-size: 7px;
          letter-spacing: 2px;
        }

        .switch-header.compact .switch-tagline {
          display: none;
        }

        .switch-header.compact .switch-tagline-separator {
          display: none;
        }

        @keyframes minute-number-slide {
          0%, 25% {
            transform: translateY(0);
          }
          31%, 57% {
            transform: translateY(calc(var(--minute-step) * -1));
          }
          63%, 89% {
            transform: translateY(calc(var(--minute-step) * -2));
          }
          95%, 100% {
            transform: translateY(calc(var(--minute-step) * -3));
          }
        }

        @keyframes minute-page-shine {
          0%, 100% { background-position: 120% 0; }
          50% { background-position: -120% 0; }
        }

        @keyframes minute-label-glow {
          0%, 100% { opacity: .7; }
          50% {
            opacity: 1;
            text-shadow: 0 0 10px rgba(56,189,248,.7);
          }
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

        @keyframes tagline-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-100%); }
        }

        @keyframes separator-sweep {
          from { transform: translateX(-110%); }
          to { transform: translateX(430%); }
        }

        @media (min-width: 1024px) {
          .switch-header {
            padding: 26px 32px;
          }

          .switch-header-inner {
            max-width: 1440px;
            margin: 0 auto;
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
            padding: 5px 32px;
          }

          .switch-header.compact .switch-options {
            width: min(100%, 520px);
            gap: 12px;
          }

          .switch-header.compact .switch-box {
            min-height: 46px;
            padding: 3px 8px;
            border-radius: 12px;
          }
        }

        @media (max-width: 480px) {
          .switch-header {
            padding: 15px 10px;
          }

          .switch-options {
            gap: 9px;
          }

          .switch-box {
            min-height: 100px;
            padding: 12px 5px;
            border-radius: 16px;
          }

          .switch-box-title {
            font-size: 15px;
          }

          .switch-box-caption {
            font-size: 9px;
          }

          .switch-header:not(.compact) {
            --minute-step: 30px;
          }

          .minute-number-track span {
            font-size: 25px;
          }

          .switch-tagline {
            margin-top: 12px;
          }

          .switch-tagline span {
            font-size: 10px;
            letter-spacing: .1em;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .switch-header,
          .switch-header::before,
          .switch-box,
          .switch-box::before,
          .minute-number-track,
          .minute-label,
          .minute-number-window::after,
          .switch-tagline span,
          .switch-tagline-separator::after {
            animation: none !important;
            transition: none !important;
          }

          .minute-number-track span:not(:first-child) {
            display: none;
          }

          .switch-tagline span {
            padding-left: 0;
          }
        }

        /* COMPACT STICKY BUTTON MODE */
        .switch-header {
          overflow-anchor: none;
          transition: box-shadow .25s ease !important;
        }

        .switch-header.compact {
          padding: 4px 10px !important;
          box-shadow: 0 4px 16px rgba(15,23,42,.12);
        }

        .switch-header.compact .switch-options {
          width: min(100%, 360px) !important;
          gap: 8px !important;
        }

        .switch-header.compact .switch-box {
          flex-direction: row !important;
          justify-content: center;
          min-height: 38px !important;
          height: 38px;
          padding: 3px 9px !important;
          gap: 5px !important;
          border-radius: 999px !important;
          transition: height .25s ease, padding .25s ease,
            border-radius .25s ease, box-shadow .25s ease !important;
        }

        .switch-header.compact .switch-box-title {
          font-size: 10px !important;
          white-space: nowrap;
        }

        .switch-header.compact .minute-display {
          flex-direction: row;
          gap: 4px;
        }

        .switch-header.compact .minute-number-window {
          height: 16px;
          min-width: 42px;
          padding: 0 5px;
          border-radius: 6px;
        }

        .switch-header.compact .minute-number-track span {
          height: 16px;
          line-height: 16px;
          font-size: 12px;
          letter-spacing: 1px;
        }

        .switch-header.compact .minute-label {
          display: none;
        }

        .switch-header.compact .switch-tagline,
        .switch-header.compact .switch-tagline-separator {
          display: none;
        }

        @media (min-width: 1024px) {
          .switch-header.compact {
            padding: 4px 32px !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .switch-header.compact .switch-box {
            transition: none !important;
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
            <span className="switch-box-caption">
              Everyday Shopping
            </span>
          </button>

          <button
            type="button"
            className={`switch-box ${active === "MINUTES" ? "active" : ""}`}
            aria-pressed={active === "MINUTES"}
            onClick={() => selectMode("MINUTES")}
          >
            <span className="switch-box-title">NOPTRIX</span>

            <span
              className="minute-display"
              aria-label="45, 55, 60 minutes"
            >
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

      <div
        className="switch-tagline-separator"
        aria-hidden="true"
      />
    </header>
  );
}
