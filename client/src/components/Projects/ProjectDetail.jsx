// src/components/Projects/ProjectDetail.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import gsap from "gsap";
import styles from "./ProjectDetail.module.css";
import { fullstackProjects } from "./data/fullstackProjects";

function ProjectDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const currentIdx = useMemo(
    () => fullstackProjects.findIndex((p) => p.slug === slug),
    [slug]
  );
  const project = currentIdx >= 0 ? fullstackProjects[currentIdx] : null;

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [fallbackImages, setFallbackImages] = useState({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const heroImageRef = useRef(null);
  const heroContentRef = useRef(null);
  const bodySectionRef = useRef(null);
  const stageImgRef = useRef(null);

  // Reset image gallery state when switching projects
  useEffect(() => {
    setActiveImageIdx(0);
    setFallbackImages({});
    setLightboxOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  // Zoom-in settle + staggered entrance animation on mount / route change
  useEffect(() => {
    if (!project) return undefined;

    const fromShowcase = Boolean(location.state?.fromShowcase);
    const ctx = gsap.context(() => {
      if (heroImageRef.current) {
        gsap.fromTo(
          heroImageRef.current,
          { scale: fromShowcase ? 1.14 : 1.06, opacity: fromShowcase ? 0.65 : 0 },
          { scale: 1, opacity: 1, duration: 0.75, ease: "power3.out" }
        );
      }
      if (heroContentRef.current) {
        gsap.fromTo(
          heroContentRef.current.children,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            delay: 0.08,
            ease: "power3.out",
          }
        );
      }
      if (bodySectionRef.current) {
        gsap.fromTo(
          bodySectionRef.current,
          { y: 28, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, delay: 0.18, ease: "power3.out" }
        );
      }
    });

    return () => ctx.revert();
  }, [project, location.state]);

  // Smooth zoom-fade when switching active gallery image
  useEffect(() => {
    if (!stageImgRef.current) return;
    gsap.fromTo(
      stageImgRef.current,
      { scale: 1.04, opacity: 0.4 },
      { scale: 1, opacity: 1, duration: 0.45, ease: "power2.out" }
    );
  }, [activeImageIdx, slug]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (!lightboxOpen || !project?.gallery?.length) return undefined;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowRight") {
        setActiveImageIdx((prev) => (prev + 1) % project.gallery.length);
      } else if (e.key === "ArrowLeft") {
        setActiveImageIdx(
          (prev) => (prev - 1 + project.gallery.length) % project.gallery.length
        );
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen, project]);

  const handleBackToShowcase = () => {
    navigate("/", { state: { scrollTo: "fullstackShowcase" } });
  };

  if (!project) {
    return (
      <section className={styles.notFoundSection}>
        <div className={styles.notFoundCard}>
          <span className={styles.eyebrow}>404 · PROJECT NOT FOUND</span>
          <h1>Build Not Found</h1>
          <p>The requested project could not be located in the full-stack showcase.</p>
          <button
            type="button"
            className={styles.ctaButton}
            onClick={handleBackToShowcase}
          >
            Back to Showcase
          </button>
        </div>
      </section>
    );
  }

  const gallery =
    project.gallery?.length > 0
      ? project.gallery
      : [{ src: project.image, title: project.title, caption: project.tagline }];

  const getImageSrc = (item, idx) =>
    fallbackImages[idx] ? project.image : item.src;

  const handleImageError = (idx) => {
    setFallbackImages((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
  };

  const activeItem = gallery[activeImageIdx] || gallery[0];
  const prevProject =
    fullstackProjects[
      (currentIdx - 1 + fullstackProjects.length) % fullstackProjects.length
    ];
  const nextProject =
    fullstackProjects[(currentIdx + 1) % fullstackProjects.length];

  return (
    <article className={styles.detailPage}>
      {/* ---------- FULL-BLEED HERO ---------- */}
      <header className={styles.heroBanner}>
        <img
          ref={heroImageRef}
          src={project.image}
          alt={`${project.title} cover`}
          className={styles.heroImage}
        />
        <div className={styles.scrim} aria-hidden="true" />

        <div className={styles.topBar}>
          <button
            type="button"
            className={styles.backButton}
            onClick={handleBackToShowcase}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M19 12H5M11 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Back to Showcase</span>
          </button>

          <span className={styles.metaBadge}>
            {project.index} &middot; {project.timeline || project.year}
          </span>
        </div>

        <div ref={heroContentRef} className={styles.heroContent}>
          <span className={styles.subtitlePill}>{project.subtitle}</span>
          <h1 className={styles.heroTitle}>{project.title}</h1>
          <p className={styles.heroTagline}>{project.tagline}</p>

          <div className={styles.heroActions}>
            {project.links?.live && (
              <a
                href={project.links.live}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.ctaButton}
              >
                <span>Live Demo</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M7 17L17 7M9 7h8v8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            )}

            {project.links?.code && (
              <a
                href={project.links.code}
                target="_blank"
                rel="noopener noreferrer"
                className={project.links?.live ? styles.secondaryButton : styles.ctaButton}
              >
                <span>Source Code</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M7 17L17 7M9 7h8v8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* ---------- MAIN CONTENT CONTAINER ---------- */}
      <div ref={bodySectionRef} className={styles.contentContainer}>
        {/* METRICS */}
        {project.metrics?.length > 0 && (
          <section className={styles.metricsGrid} aria-label="Project metrics">
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Role</span>
              <strong className={styles.metricValue}>{project.role}</strong>
            </div>
            {project.metrics.map((metric) => (
              <div key={metric.label} className={styles.metricCard}>
                <span className={styles.metricLabel}>{metric.label}</span>
                <strong className={styles.metricValue}>{metric.value}</strong>
              </div>
            ))}
          </section>
        )}

        {/* MULTI-IMAGE INTERACTIVE GALLERY */}
        <section className={styles.sectionBlock} aria-label="Project gallery">
          <div className={styles.sectionHeadingRow}>
            <div>
              <span className={styles.eyebrow}>VISUAL TOUR</span>
              <h2 className={styles.sectionTitle}>
                Build <span className={styles.highlightText}>Gallery</span>
              </h2>
            </div>
            <span className={styles.galleryCounter}>
              {String(activeImageIdx + 1).padStart(2, "0")} /{" "}
              {String(gallery.length).padStart(2, "0")}
            </span>
          </div>

          <div className={styles.galleryStage}>
            <div
              className={styles.stageViewport}
              onClick={() => setLightboxOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setLightboxOpen(true);
                }
              }}
              aria-label={`Expand ${activeItem.title}`}
            >
              <img
                ref={stageImgRef}
                src={getImageSrc(activeItem, activeImageIdx)}
                alt={activeItem.title}
                className={styles.stageImage}
                onError={() => handleImageError(activeImageIdx)}
              />

              <span className={styles.expandBadge}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Zoom View</span>
              </span>

              {fallbackImages[activeImageIdx] && (
                <span className={styles.fallbackNote}>
                  Preview fallback ({activeItem.src.split("/").pop()})
                </span>
              )}
            </div>

            <div className={styles.stageCaptionBar}>
              <div>
                <h3 className={styles.stageCaptionTitle}>{activeItem.title}</h3>
                <p className={styles.stageCaptionText}>{activeItem.caption}</p>
              </div>
              <div className={styles.stageArrows}>
                <button
                  type="button"
                  className={styles.arrowBtn}
                  onClick={() =>
                    setActiveImageIdx(
                      (prev) => (prev - 1 + gallery.length) % gallery.length
                    )
                  }
                  aria-label="Previous image"
                >
                  &lsaquo;
                </button>
                <button
                  type="button"
                  className={styles.arrowBtn}
                  onClick={() =>
                    setActiveImageIdx((prev) => (prev + 1) % gallery.length)
                  }
                  aria-label="Next image"
                >
                  &rsaquo;
                </button>
              </div>
            </div>
          </div>

          <div className={styles.thumbGrid}>
            {gallery.map((item, idx) => {
              const isSelected = idx === activeImageIdx;
              return (
                <button
                  key={`${project.slug}-thumb-${idx}`}
                  type="button"
                  className={`${styles.thumbCard} ${isSelected ? styles.activeThumb : ""}`}
                  onClick={() => setActiveImageIdx(idx)}
                  aria-current={isSelected ? "true" : undefined}
                >
                  <div className={styles.thumbMedia}>
                    <img
                      src={getImageSrc(item, idx)}
                      alt={item.title}
                      onError={() => handleImageError(idx)}
                    />
                  </div>
                  <div className={styles.thumbMeta}>
                    <span className={styles.thumbIndex}>
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className={styles.thumbTitle}>{item.title}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* OVERVIEW + HIGHLIGHTS */}
        <section className={styles.overviewGrid}>
          <div className={styles.glassPanel}>
            <span className={styles.eyebrow}>OVERVIEW</span>
            <h2 className={styles.panelTitle}>Project Context</h2>
            <p className={styles.overviewText}>{project.overview}</p>

            <div className={styles.stackSection}>
              <h3 className={styles.subHeading}>Core Stack</h3>
              <ul className={styles.stackList}>
                {project.stack.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className={styles.glassPanel}>
            <span className={styles.eyebrow}>DELIVERABLES</span>
            <h2 className={styles.panelTitle}>Key Highlights</h2>
            <ul className={styles.highlightsList}>
              {project.highlights.map((item) => (
                <li key={item}>
                  <span className={styles.bulletDot} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ARCHITECTURE BREAKDOWN */}
        {project.architecture?.length > 0 && (
          <section className={styles.sectionBlock} aria-label="System architecture">
            <div className={styles.sectionHeadingRow}>
              <div>
                <span className={styles.eyebrow}>ENGINEERING</span>
                <h2 className={styles.sectionTitle}>
                  System <span className={styles.highlightText}>Architecture</span>
                </h2>
              </div>
            </div>

            <div className={styles.archGrid}>
              {project.architecture.map((mod, idx) => (
                <div key={mod.title} className={styles.archCard}>
                  <span className={styles.archNum}>
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3 className={styles.archTitle}>{mod.title}</h3>
                  <p className={styles.archDetail}>{mod.detail}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* NEXT / PREVIOUS PROJECT */}
        <nav className={styles.projectPager} aria-label="Adjacent full stack projects">
          <button
            type="button"
            className={styles.pagerCard}
            onClick={() =>
              navigate(`/projects/${prevProject.slug}`, {
                state: { fromShowcase: true },
              })
            }
          >
            <span className={styles.pagerDir}>&larr; Previous Build</span>
            <strong className={styles.pagerTitle}>
              {prevProject.index} · {prevProject.title}
            </strong>
            <span className={styles.pagerSub}>{prevProject.subtitle}</span>
          </button>

          <button
            type="button"
            className={`${styles.pagerCard} ${styles.pagerRight}`}
            onClick={() =>
              navigate(`/projects/${nextProject.slug}`, {
                state: { fromShowcase: true },
              })
            }
          >
            <span className={styles.pagerDir}>Next Build &rarr;</span>
            <strong className={styles.pagerTitle}>
              {nextProject.index} · {nextProject.title}
            </strong>
            <span className={styles.pagerSub}>{nextProject.subtitle}</span>
          </button>
        </nav>
      </div>

      {/* ---------- LIGHTBOX MODAL ---------- */}
      {lightboxOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className={styles.lightboxBackdrop}
            onClick={() => setLightboxOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
          >
            <div
              className={styles.lightboxDialog}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.lightboxTop}>
                <span>
                  {String(activeImageIdx + 1).padStart(2, "0")} /{" "}
                  {String(gallery.length).padStart(2, "0")} — {activeItem.title}
                </span>
                <button
                  type="button"
                  className={styles.lightboxClose}
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close lightbox"
                >
                  &times;
                </button>
              </div>

              <div className={styles.lightboxMedia}>
                <img
                  src={getImageSrc(activeItem, activeImageIdx)}
                  alt={activeItem.title}
                />
              </div>

              <div className={styles.lightboxBottom}>
                <p>{activeItem.caption}</p>
                <div className={styles.stageArrows}>
                  <button
                    type="button"
                    className={styles.arrowBtn}
                    onClick={() =>
                      setActiveImageIdx(
                        (prev) => (prev - 1 + gallery.length) % gallery.length
                      )
                    }
                    aria-label="Previous gallery image"
                  >
                    &lsaquo;
                  </button>
                  <button
                    type="button"
                    className={styles.arrowBtn}
                    onClick={() =>
                      setActiveImageIdx((prev) => (prev + 1) % gallery.length)
                    }
                    aria-label="Next gallery image"
                  >
                    &rsaquo;
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </article>
  );
}

export default ProjectDetail;
