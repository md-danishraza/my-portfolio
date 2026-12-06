// src/components/Footer.jsx
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaGithub, FaLinkedin, FaInstagram, FaHeart, MdEmail } from "./icons";
import styles from "./Footer.module.css";

const SOCIAL_LINKS = [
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
    url: "mailto:md.danish0raza@gmail.com",
    label: "Email",
  },
];

const QUICK_LINKS = [
  { name: "Home", sectionId: null, href: "#" },
  { name: "Projects", sectionId: "projects", href: "#projects" },
  { name: "Stats", sectionId: "github", href: "#github" },
  { name: "Experience", sectionId: "experience", href: "#experience" },
  { name: "Contact", sectionId: "contact", href: "#contact" },
];

function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (e, sectionId) => {
    if (location.pathname !== "/") {
      e.preventDefault();
      if (sectionId) {
        navigate("/", { state: { scrollTo: sectionId } });
      } else {
        navigate("/");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    if (!sectionId) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.topRow}>
          {/* <div className={styles.brand}>
            <span className={styles.brandName}>
              <span className={styles.brandDot} aria-hidden="true" />
              MD. DANISH RAZA
            </span>
            <span className={styles.brandRole}>Full Stack Developer</span>
          </div> */}

          <nav className={styles.nav} aria-label="Footer navigation">
            {QUICK_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className={styles.navLink}
                onClick={(e) => handleNavClick(e, link.sectionId)}
              >
                {link.name}
              </a>
            ))}
          </nav>

          <div className={styles.actions}>
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label={link.label}
                title={link.label}
              >
                {link.icon}
              </a>
            ))}

            <button
              type="button"
              onClick={scrollToTop}
              className={styles.topBtn}
              aria-label="Back to top"
              title="Back to top"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path
                  d="M12 19V5M5 12l7-7 7 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </button>
          </div>
        </div>

        <div className={styles.bottomRow}>
          <p className={styles.copyright}>&copy; {currentYear} Md. Danish Raza</p>
          <p className={styles.madeWith}>
            <span>Crafted with</span>
            <FaHeart className={styles.heart} aria-hidden="true" />
            <span>in React</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
