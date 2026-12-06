// src/components/Projects/CaseStudyModal.jsx
import React, { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import styles from "./CaseStudyModal.module.css";

const STACK_FOCUS_MAP = {
  FullStack: "End-to-End Architecture & APIs",
  Next: "SSR / App Router & Edge Performance",
  React: "Component Architecture & State Flow",
  CssLib: "Design Systems & Responsive UI",
  Vanilla: "Core Web APIs & Zero-Dep DOM",
};

function CaseStudyModal({
  entry,
  index,
  total,
  originRect,
  onClose,
  onPrev,
  onNext,
}) {
  const backdropRef = useRef(null);
  const dialogRef = useRef(null);
  const contentRef = useRef(null);
  const isClosingRef = useRef(false);
  const hasAnimatedOpenRef = useRef(false);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !dialogRef.current || !backdropRef.current) {
      onClose();
      return;
    }

    const tl = gsap.timeline({ onComplete: onClose });
    tl.to(
      dialogRef.current,
      { scale: 0.94, opacity: 0, duration: 0.22, ease: "power2.in" },
      0
    );
    tl.to(backdropRef.current, { opacity: 0, duration: 0.22, ease: "power2.in" }, 0);
  }, [onClose]);

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight) + scroll lock
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "ArrowLeft") {
        onPrev();
      } else if (e.key === "ArrowRight") {
        onNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleClose, onPrev, onNext]);

  // FLIP-style layout expansion from clicked Bento card rect into modal
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const backdrop = backdropRef.current;
    if (!dialog || !backdrop) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;

    const ctx = gsap.context(() => {
      if (!hasAnimatedOpenRef.current) {
        hasAnimatedOpenRef.current = true;

        gsap.fromTo(
          backdrop,
          { opacity: 0 },
          { opacity: 1, duration: 0.3, ease: "power2.out" }
        );

        if (originRect) {
          const target = dialog.getBoundingClientRect();
          const dx =
            originRect.left +
            originRect.width * 0.5 -
            (target.left + target.width * 0.5);
          const dy =
            originRect.top +
            originRect.height * 0.5 -
            (target.top + target.height * 0.5);
          const sx = Math.max(0.25, originRect.width / Math.max(1, target.width));
          const sy = Math.max(0.25, originRect.height / Math.max(1, target.height));

          gsap.fromTo(
            dialog,
            { x: dx, y: dy, scaleX: sx, scaleY: sy, opacity: 0.75 },
            {
              x: 0,
              y: 0,
              scaleX: 1,
              scaleY: 1,
              opacity: 1,
              duration: 0.44,
              ease: "power3.inOut",
              clearProps: "transform",
            }
          );
        } else {
          gsap.fromTo(
            dialog,
            { scale: 0.92, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.35, ease: "power3.out" }
          );
        }
      }

      if (contentRef.current) {
        gsap.fromTo(
          contentRef.current.children,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.36,
            stagger: 0.05,
            delay: 0.12,
            ease: "power2.out",
            clearProps: "transform",
          }
        );
      }
    });

    return () => ctx.revert();
  }, [entry, originRect]);

  if (!entry || typeof document === "undefined") return null;

  const project = entry.fields || {};
  const imgUrl = project.image?.fields?.file?.url;
  const createdYear = entry.sys?.createdAt
    ? new Date(entry.sys.createdAt).getFullYear()
    : null;
  const stackLabel = project.stack || "Web";
  const focusLabel = STACK_FOCUS_MAP[stackLabel] || "Modern Web Application";

  return createPortal(
    <div
      ref={backdropRef}
      className={styles.backdrop}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} case study`}
    >
      <div
        ref={dialogRef}
        className={styles.dialog}
        onClick={(e) => e.stopPropagation()}
      >
        <header className={styles.topBar}>
          <div className={styles.metaCluster}>
            <span className={styles.indexPill}>
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <span className={styles.stackBadge}>{stackLabel}</span>
            {project.url && (
              <span className={styles.liveBadge}>
                <span className={styles.liveDot} aria-hidden="true" />
                Live Deployment
              </span>
            )}
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label="Close case study"
          >
            &times;
          </button>
        </header>

        <div ref={contentRef} className={styles.bodyScroll}>
          {imgUrl && (
            <div className={styles.heroMedia}>
              <img
                src={`${imgUrl}?w=1400&q=85&fm=webp`}
                alt={project.image?.fields?.title || project.title}
              />
              <div className={styles.heroMediaGradient} aria-hidden="true" />
            </div>
          )}

          <div className={styles.detailsGrid}>
            <div className={styles.mainInfo}>
              <h2 className={styles.title}>{project.title}</h2>
              <p className={styles.description}>
                {project.description ||
                  "A modern web application crafted with clean architecture, responsive layouts, and performance-first engineering."}
              </p>

              <div className={styles.actions}>
                {project.url && (
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.primaryCta}
                  >
                    <span>Launch Live</span>
                    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                      <path
                        d="M7 17L17 7M9 7h8v8"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    </svg>
                  </a>
                )}

                {project.code && (
                  <a
                    href={project.code}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondaryCta}
                  >
                    <span>Source Code</span>
                    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                      <path
                        d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"
                        stroke="currentColor"
                        strokeWidth="2"
                        fill="none"
                      />
                    </svg>
                  </a>
                )}
              </div>
            </div>

            <aside className={styles.specPanel}>
              <span className={styles.specHeading}>BUILD SNAPSHOT</span>
              <dl className={styles.specList}>
                <div className={styles.specRow}>
                  <dt>Category</dt>
                  <dd>{stackLabel}</dd>
                </div>
                <div className={styles.specRow}>
                  <dt>Focus</dt>
                  <dd>{focusLabel}</dd>
                </div>
                <div className={styles.specRow}>
                  <dt>Status</dt>
                  <dd>{project.url ? "Live & Accessible" : "Repository Build"}</dd>
                </div>
                {createdYear && (
                  <div className={styles.specRow}>
                    <dt>Year</dt>
                    <dd>{createdYear}</dd>
                  </div>
                )}
              </dl>
            </aside>
          </div>
        </div>

        {total > 1 && (
          <footer className={styles.pager}>
            <button type="button" className={styles.pagerBtn} onClick={onPrev}>
              &larr; Prev Build
            </button>
            <button type="button" className={styles.pagerBtn} onClick={onNext}>
              Next Build &rarr;
            </button>
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
}

export default CaseStudyModal;
