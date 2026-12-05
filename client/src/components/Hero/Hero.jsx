// src/components/Hero/Hero.jsx
import React from "react";
import HeroReveal from "./HeroReveal";
import StrokeDrawType from "../TextAnimation/StrokeDrawType";
import WhirlwindText from "../TextAnimation/WhirlwindText";
import { MdEmail } from "../icons";
import {
  FaGithub,
  FaLinkedin,
  FaInstagram,
  FaArrowDown,
} from "react-icons/fa";
import styles from "./Hero.module.css";

function Hero() {

  const socialLinks = [
    {
      icon: <FaGithub />,
      url: "https://github.com/md-danishraza",
      label: "GitHub",
    },
    {
      icon: <FaLinkedin />,
      url: "https://www.linkedin.com/in/md-danish-raza-2039b5276/",
      label: "LinkedIn",
    },
    {
      icon: <FaInstagram />,
      url: "https://www.instagram.com/renderstic/",
      label: "Instagram",
    },
    {
      icon: <MdEmail />,
      url: "mailto:danish.raza@example.com",
      label: "Email",
    },
  ];

  return (
    <section className={styles["hero-section"]}>
      {/* Background decoration */}
      <div className={styles["hero-bg-decoration"]}>
        <div
          className={`${styles["decoration-circle"]} ${styles["circle-1"]}`}
        ></div>
        <div
          className={`${styles["decoration-circle"]} ${styles["circle-2"]}`}
        ></div>
        <div
          className={`${styles["decoration-circle"]} ${styles["circle-3"]}`}
        ></div>
      </div>

      <div className={styles["hero-container"]}>
        <div className={styles["hero-content"]}>
          {/* Left Column - Info */}
          <div className={styles.info}>
            {/* <div className={styles["info-badge"]}>
              <span className={styles["badge-text"]}>
                Welcome to my portfolio
                <br /> A showcase of creativity and craft
              </span>
              <span className={styles["badge-dot"]}></span>
            </div> */}

            <h1 className={styles["hero-title"]}>
              <span className={styles["title-greeting"]}>Hi, I'm</span>
              <StrokeDrawType
                text="Md. Danish Raza"
                trigger="mount"
                align="left"
                fontSize={56}
                fontWeight={700}
                letterSpacing={0.015}
                strokeWidth={1.6}
                duration={1.3}
                stagger={0.08}
                delay={0.1}
                drainOnHover
                className={styles["stroke-name"]}
              />
              <StrokeDrawType
                text="Software Developer"
                highlightText="Developer"
                trigger="mount"
                align="left"
                fontSize={40}
                fontWeight={700}
                letterSpacing={0.015}
                strokeWidth={1.5}
                duration={1.25}
                stagger={0.07}
                delay={0.55}
                drainOnHover
                className={styles["stroke-role"]}
              />
            </h1>

            <WhirlwindText
              text="B.Voc. SDE at Ramanujan College, DU • Full Stack Developer • Tenacity to learn anything • JS/TS Enthusiast"
              delay={0.55}
              className={styles["hero-description"]}
            />

            <div className={styles["hero-stats"]}>
              <div className={styles["stat-item"]}>
                <span className={styles["stat-number"]}>2+</span>
                <span className={styles["stat-label"]}>Years Experience</span>
              </div>
              <div className={styles["stat-item"]}>
                <span className={styles["stat-number"]}>30+</span>
                <span className={styles["stat-label"]}>Projects</span>
              </div>
              <div className={styles["stat-item"]}>
                <span className={styles["stat-number"]}>10+</span>
                <span className={styles["stat-label"]}>Technologies</span>
              </div>
            </div>

            <div className={styles["hero-cta"]}>
              <a href="#projects" className={styles["cta-primary"]}>
                View My Work
                <svg
                  className={styles["cta-arrow"]}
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
              <a href="#contact" className={styles["cta-secondary"]}>
                Let's Talk
              </a>
            </div>

            {/* <div className={styles["hero-social"]}>
              <span className={styles["social-label"]}>Connect with me:</span>
              <div className={styles["social-links"]}>
                {socialLinks.map((link, index) => (
                  <a
                    key={index}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["social-link"]}
                    aria-label={link.label}
                  >
                    {link.icon}
                  </a>
                ))}
              </div>
            </div> */}
          </div>

          {/* Right Column - Interactive Scratch-to-3D Portrait */}
          <div className={styles["image-wrapper"]}>
            <HeroReveal />
          </div>
        </div>

        {/* Scroll indicator */}
        <div className={styles["scroll-indicator"]}>
          <a href="#projects" className={styles["scroll-link"]}>
            <span className={styles["scroll-text"]}>Scroll Down</span>
            <FaArrowDown className={styles["scroll-icon"]} />
          </a>
        </div>
      </div>
    </section>
  );
}

export default Hero;
