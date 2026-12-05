// Experience.jsx
import React, { useState } from "react";
import { experiences, techColors } from "./Data.js";
import { FaCalendar, FaMapMarkerAlt, FaBriefcase } from "../icons.jsx";
import { HiCode, HiOutlineOfficeBuilding } from "../icons.jsx";
import { MdWork } from "react-icons/md";
import useScrollReveal from "../../utils/useScrollReveal";
import StrokeDrawType from "../TextAnimation/StrokeDrawType";
import WhirlwindText from "../TextAnimation/WhirlwindText";
import styles from "./Experience.module.css";

function Experience() {
  const [expandedId, setExpandedId] = useState(null);

  useScrollReveal(`.${styles.header}`, { origin: "top", delay: 200 });
  useScrollReveal(`.${styles.timelineItem}`, {
    origin: "bottom",
    interval: 150,
    viewFactor: 0.1,
  });

  // Reverse experiences so newest appears at the top
  const orderedExperiences = [...experiences].reverse();

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <section className={styles.section} id="experience">
      <div className={styles.container}>
        {/* Section Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>
            <MdWork className={styles.titleIcon} />
            <StrokeDrawType
              text="Professional Experience"
              highlightText="Experience"
              trigger="in-view"
              align="center"
              inline
              fontSize={46}
              fontWeight={700}
              letterSpacing={0.015}
              strokeWidth={1.6}
              duration={1.35}
              stagger={0.06}
              delay={0.1}
              drainOnHover
            />
          </h2>
          <WhirlwindText
            text="My journey in software development engineering"
            trigger="in-view"
            delay={0.35}
            className={styles.subtitle}
          />
        </div>

        {/* Timeline */}
        <div className={styles.timeline}>
          {orderedExperiences.map((exp, index) => (
            <div
              key={exp.id}
              className={`${styles.timelineItem} ${
                index % 2 === 0 ? styles.left : styles.right
              }`}
            >
              {/* Timeline Dot with Icon */}
              <div
                className={styles.timelineDot}
                style={{ "--dot-color": exp.color || "var(--highlight)" }}
              >
                <span className={styles.dotIcon}>{exp.icon || "💼"}</span>
              </div>

              {/* Content Card */}
              <div
                className={`${styles.contentCard} ${
                  expandedId === exp.id ? styles.expanded : ""
                }`}
                style={{ "--card-accent": exp.color || "var(--highlight)" }}
              >
                {/* Card Header */}
                <div
                  className={styles.cardHeader}
                  onClick={() => toggleExpand(exp.id)}
                >
                  <div className={styles.headerLeft}>
                    <h3 className={styles.jobTitle}>{exp.title}</h3>
                    <div className={styles.companyInfo}>
                      <HiOutlineOfficeBuilding className={styles.infoIcon} />
                      <span className={styles.companyName}>{exp.company}</span>
                    </div>
                  </div>
                  <div className={styles.headerRight}>
                    <span className={styles.expandIcon}>
                      {expandedId === exp.id ? "−" : "+"}
                    </span>
                  </div>
                </div>

                {/* Job Meta Info */}
                <div className={styles.jobMeta}>
                  <span className={styles.metaItem}>
                    <FaCalendar className={styles.metaIcon} />
                    {exp.startDate} - {exp.endDate}
                  </span>
                  <span className={styles.metaItem}>
                    <FaMapMarkerAlt className={styles.metaIcon} />
                    {exp.location}
                  </span>
                  <span className={`${styles.metaItem} ${styles.jobType}`}>
                    <FaBriefcase className={styles.metaIcon} />
                    {exp.type}
                  </span>
                </div>

                {/* Achievements (Expandable) */}
                <div
                  className={`${styles.achievements} ${
                    expandedId === exp.id ? styles.show : ""
                  }`}
                >
                  <ul className={styles.achievementsList}>
                    {exp.achievements.map((achievement, i) => (
                      <li key={i} className={styles.achievementItem}>
                        <span className={styles.bulletPoint}>▹</span>
                        {achievement}
                      </li>
                    ))}
                  </ul>

                  {/* Technologies Used */}
                  <div className={styles.techStack}>
                    <HiCode className={styles.techIcon} />
                    <div className={styles.techTags}>
                      {exp.technologies.map((tech) => (
                        <span
                          key={tech}
                          className={styles.techTag}
                          style={{
                            backgroundColor:
                              techColors[tech] || techColors.default,
                            boxShadow: `0 2px 8px ${techColors[tech]}40`,
                          }}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Year Badge */}
                <div className={styles.yearBadge}>
                  {exp.startDate.split(" ")[1] || exp.startDate}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* View More Link */}
        <div className={styles.viewMore}>
          <a
            href="https://www.linkedin.com/in/md-danish-raza-2039b5276/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.viewMoreLink}
          >
            View full profile on LinkedIn
            <svg
              className={styles.linkArrow}
              viewBox="0 0 24 24"
              width="18"
              height="18"
            >
              <path
                d="M5 12h14M12 5l7 7-7 7"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}

export default Experience;