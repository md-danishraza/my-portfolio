// src/components/Projects/Project.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useFetchProjects from "../../hooks/useFetchProjects";
import Item from "./Item";
import CaseStudyModal from "./CaseStudyModal";
import { DataLoader } from "../Loader/Loader";
import styles from "./Project.module.css";
import FullStackShowcase from "./FullStackShowcase";
import StrokeDrawType from "../TextAnimation/StrokeDrawType";
import WhirlwindText from "../TextAnimation/WhirlwindText";

const MENUS = ["All", "Vanilla", "CssLib", "React", "Next", "FullStack"];

function getBentoSize(index, visibleTotal) {
  if (visibleTotal === 1) return "full";
  if (visibleTotal === 2) return "half";
  if (visibleTotal === 3) return index === 0 ? "feature" : "compact";
  const slot = index % 6;
  if (slot === 0) return "feature";
  if (slot === 1 || slot === 2) return "compact";
  return "medium";
}

function Project() {
  const { loading, projects, error } = useFetchProjects();
  const [visibleCount, setVisibleCount] = useState(6);
  const [activeFilter, setActiveFilter] = useState("All");
  const [visibleCards, setVisibleCards] = useState(() => new Set());
  const [modalState, setModalState] = useState(null); // { index, originRect }

  const gridRef = useRef(null);

  const handleMenu = (stack) => {
    setActiveFilter(stack);
    setVisibleCount(6);
    setVisibleCards(new Set());
    setModalState(null);
  };

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + 6);
  };

  const handleCollapse = () => {
    setVisibleCount(6);
  };

  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    if (activeFilter === "All") return projects;
    return projects.filter((project) => project.fields?.stack === activeFilter);
  }, [projects, activeFilter]);

  const visibleProjects = useMemo(
    () => filteredProjects.slice(0, visibleCount),
    [filteredProjects, visibleCount]
  );

  // Live metrics derived directly from Contentful entries
  const metrics = useMemo(() => {
    if (!projects?.length) return null;
    const source = activeFilter === "All" ? projects : filteredProjects;
    const liveCount = source.filter((p) => Boolean(p.fields?.url)).length;
    const repoCount = source.filter((p) => Boolean(p.fields?.code)).length;
    const stacks = new Set(
      projects.map((p) => p.fields?.stack).filter(Boolean)
    ).size;

    return [
      { label: "Total Builds", value: String(source.length).padStart(2, "0") },
      { label: "Live Deployed", value: String(liveCount).padStart(2, "0") },
      { label: "Open Source", value: String(repoCount).padStart(2, "0") },
      { label: "Tech Stacks", value: String(stacks).padStart(2, "0") },
    ];
  }, [projects, filteredProjects, activeFilter]);

  // Single shared IntersectionObserver for all Bento cards
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || visibleProjects.length === 0) return undefined;

    const cards = Array.from(grid.querySelectorAll("[data-bento-index]"));
    if (!cards.length) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setVisibleCards(new Set(visibleProjects.map((_, i) => i)));
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        const revealed = [];
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-bento-index"));
            if (!Number.isNaN(idx)) revealed.push(idx);
            io.unobserve(entry.target);
          }
        }
        if (revealed.length > 0) {
          setVisibleCards((prev) => {
            const next = new Set(prev);
            for (const idx of revealed) next.add(idx);
            return next;
          });
        }
      },
      { rootMargin: "80px", threshold: 0.08 }
    );

    cards.forEach((card) => io.observe(card));
    return () => io.disconnect();
  }, [visibleProjects]);

  const handleOpenCard = useCallback((index, cardEl) => {
    const rect = cardEl?.getBoundingClientRect();
    setModalState({
      index,
      originRect: rect
        ? {
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          }
        : null,
    });
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalState(null);
  }, []);

  const handlePrevModal = useCallback(() => {
    setModalState((prev) => {
      if (!prev || visibleProjects.length === 0) return prev;
      return {
        index:
          (prev.index - 1 + visibleProjects.length) % visibleProjects.length,
        originRect: null,
      };
    });
  }, [visibleProjects.length]);

  const handleNextModal = useCallback(() => {
    setModalState((prev) => {
      if (!prev || visibleProjects.length === 0) return prev;
      return {
        index: (prev.index + 1) % visibleProjects.length,
        originRect: null,
      };
    });
  }, [visibleProjects.length]);

  if (error) {
    return <div className="error">Failed to load projects: {error}</div>;
  }

  const activeModalEntry =
    modalState !== null ? visibleProjects[modalState.index] : null;

  return (
    <>
      <FullStackShowcase />
      <div className={styles["project-section"]} id="projects">
        <div className={styles["project-container"]}>
          <div className={styles["section-header"]}>
            <h1 className={styles["section-title"]}>
              <StrokeDrawType
                text="All Projects"
                highlightText="All"
                trigger="in-view"
                align="center"
                fontSize={58}
                fontWeight={700}
                letterSpacing={0.015}
                strokeWidth={1.6}
                duration={1.3}
                stagger={0.08}
                delay={0.1}
                drainOnHover
              />
            </h1>

            <WhirlwindText
              text="Showcasing my best work"
              trigger="in-view"
              delay={0.35}
              className={styles["section-subtitle"]}
            />
          </div>

          {/* Live Bento Metrics Strip */}
          {!loading && metrics && (
            <div className={styles["bento-metrics"]} aria-label="Project metrics">
              {metrics.map((m) => (
                <div key={m.label} className={styles["metric-pill"]}>
                  <span className={styles["metric-value"]}>{m.value}</span>
                  <span className={styles["metric-label"]}>{m.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Stack Filter Bar */}
          <div className={styles["filter-wrapper"]}>
            <div className={styles.menus}>
              {MENUS.map((stack) => (
                <button
                  key={stack}
                  type="button"
                  onClick={() => handleMenu(stack)}
                  className={`${styles["filter-btn"]} ${
                    activeFilter === stack ? styles.active : ""
                  }`}
                >
                  {stack}
                  {activeFilter === stack && (
                    <span className={styles["active-indicator"]}></span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <DataLoader text="Fetching Projects" />
          ) : (
            <>
              <div ref={gridRef} className={styles["projects-bento-grid"]}>
                {visibleProjects.map((entry, i) => (
                  <Item
                    key={entry.sys?.id || entry.fields?.title || i}
                    entry={entry}
                    index={i}
                    size={getBentoSize(i, visibleProjects.length)}
                    isVisible={visibleCards.has(i)}
                    onOpen={handleOpenCard}
                  />
                ))}
              </div>

              {filteredProjects.length > 0 && (
                <div className={styles["pagination-wrapper"]}>
                  <div className={styles["pagination-buttons"]}>
                    {filteredProjects.length > visibleCount && (
                      <button
                        type="button"
                        onClick={handleLoadMore}
                        className={styles["load-more"]}
                      >
                        <span>Load More</span>
                        <svg
                          className={styles["arrow-icon"]}
                          viewBox="0 0 24 24"
                          width="20"
                          height="20"
                        >
                          <path d="M7 10l5 5 5-5H7z" fill="currentColor" />
                        </svg>
                      </button>
                    )}
                    {visibleCount >= filteredProjects.length &&
                      filteredProjects.length > 6 && (
                        <button
                          type="button"
                          onClick={handleCollapse}
                          className={styles.collapse}
                        >
                          <span>Collapse</span>
                          <svg
                            className={styles["arrow-icon"]}
                            viewBox="0 0 24 24"
                            width="20"
                            height="20"
                          >
                            <path d="M7 14l5-5 5 5H7z" fill="currentColor" />
                          </svg>
                        </button>
                      )}
                  </div>
                  <div className={styles["projects-count"]}>
                    Showing {visibleProjects.length} of{" "}
                    {filteredProjects.length} projects &middot; Click any card
                    for case study
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {activeModalEntry && (
        <CaseStudyModal
          entry={activeModalEntry}
          index={modalState.index}
          total={visibleProjects.length}
          originRect={modalState.originRect}
          onClose={handleCloseModal}
          onPrev={handlePrevModal}
          onNext={handleNextModal}
        />
      )}
    </>
  );
}

export default Project;
