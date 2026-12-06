// src/components/Projects/Item.jsx
import React, { memo, useRef, useState } from "react";
import styles from "./Item.module.css";

const SIZE_CLASS_MAP = {
  feature: styles.spanFeature,
  compact: styles.spanCompact,
  medium: styles.spanMedium,
  half: styles.spanHalf,
  full: styles.spanFull,
};

const Item = memo(({ entry, index, size = "medium", isVisible, onOpen }) => {
  const [loaded, setLoaded] = useState(false);
  const cardRef = useRef(null);

  const project = entry?.fields || {};
  const imgUrl = project.image?.fields?.file?.url;
  const createdYear = entry?.sys?.createdAt
    ? new Date(entry.sys.createdAt).getFullYear()
    : null;
  const sizeClass = SIZE_CLASS_MAP[size] || styles.spanMedium;

  const handleOpen = () => {
    onOpen?.(index, cardRef.current);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleOpen();
    }
  };

  return (
    <article
      ref={cardRef}
      data-bento-index={index}
      className={`${styles.bentoCard} ${sizeClass} ${isVisible ? styles.visible : ""}`}
      style={{ transitionDelay: isVisible ? `${(index % 6) * 45}ms` : "0ms" }}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Open case study for ${project.title || "project"}`}
    >
      {/* Top Floating Index, Live Indicator & Stack Pill */}
      <div className={styles.topPills}>
        <span className={styles.indexTag}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className={styles.pillGroup}>
          {project.url && (
            <span className={styles.liveIndicator}>
              <span className={styles.liveDot} aria-hidden="true" />
              Live
            </span>
          )}
          <span className={styles.stackBadge}>{project.stack || "Web"}</span>
        </div>
      </div>

      {/* Optimized Thumbnail */}
      <div className={styles.mediaWrap}>
        <div
          className={styles.placeholder}
          style={{ opacity: loaded ? 0 : 1 }}
          aria-hidden="true"
        />
        {imgUrl && (
          <img
            className={`${styles.image} ${loaded ? styles.loaded : ""}`}
            src={`${imgUrl}?w=600&q=80&fm=webp`}
            srcSet={`
              ${imgUrl}?w=400&q=80&fm=webp 400w,
              ${imgUrl}?w=800&q=80&fm=webp 800w,
              ${imgUrl}?w=1200&q=80&fm=webp 1200w
            `}
            sizes={
              size === "feature" || size === "full"
                ? "(max-width: 680px) 100vw, 60vw"
                : "(max-width: 680px) 100vw, 35vw"
            }
            alt={project.image?.fields?.title || project.title}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
          />
        )}
        <div className={styles.mediaScrim} aria-hidden="true" />
      </div>

      {/* Bento Content */}
      <div className={styles.cardBody}>
        <div className={styles.titleRow}>
          <h2 className={styles.title}>{project.title}</h2>
          {createdYear && <span className={styles.yearLabel}>{createdYear}</span>}
        </div>

        <p className={styles.description}>
          {project.description ||
            "A modern web application built with cutting-edge technologies."}
        </p>

        <div className={styles.footerRow}>
          <div className={styles.quickLinks}>
            {project.url && (
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.quickLink}
                onClick={(e) => e.stopPropagation()}
              >
                Live
              </a>
            )}
            {project.code && (
              <a
                href={project.code}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.quickLink}
                onClick={(e) => e.stopPropagation()}
              >
                Code
              </a>
            )}
          </div>

          <span className={styles.expandCue}>
            Case Study
            <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
              <path
                d="M7 17L17 7M9 7h8v8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </span>
        </div>
      </div>
    </article>
  );
});

export default Item;
