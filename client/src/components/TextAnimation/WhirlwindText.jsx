// src/components/TextAnimation/WhirlwindText.jsx
import React, { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import styles from "./TextAnimation.module.css";

function WhirlwindText({
  text = "",
  as: Tag = "p",
  trigger = "mount",
  delay = 0.45,
  className = "",
}) {
  const containerRef = useRef(null);
  const words = useMemo(() => String(text).split(" "), [text]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wordEls = Array.from(el.querySelectorAll(`.${styles["whirlwind-word"]}`));
    if (!wordEls.length) return undefined;

    if (reduced) {
      gsap.set(wordEls, { clearProps: "all", opacity: 1 });
      return undefined;
    }

    let ctx;
    let io;

    const runAnimation = () => {
      ctx = gsap.context(() => {
        gsap.fromTo(
          wordEls,
          {
            opacity: 0,
            x: (i) => Math.cos(i * 0.65) * 14,
            y: (i) => Math.sin(i * 0.65) * 12 + 8,
            rotation: (i) => (i % 2 === 0 ? -6 : 6),
            scale: 0.92,
            filter: "blur(3px)",
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.75,
            delay,
            stagger: 0.03,
            ease: "power3.out",
            clearProps: "filter,transform",
          }
        );
      }, containerRef);
    };

    if (trigger === "in-view" && typeof IntersectionObserver !== "undefined") {
      gsap.set(wordEls, { opacity: 0 });
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            io.disconnect();
            runAnimation();
          }
        },
        { threshold: 0.2 }
      );
      io.observe(el);
    } else {
      runAnimation();
    }

    return () => {
      io?.disconnect();
      ctx?.revert();
    };
  }, [words, delay, trigger]);

  const handleMouseEnter = () => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const wordEls = Array.from(el.querySelectorAll(`.${styles["whirlwind-word"]}`));
    if (!wordEls.length) return;

    gsap.killTweensOf(wordEls);
    gsap.fromTo(
      wordEls,
      {
        x: (i) => Math.cos(i * 0.7) * 4,
        y: (i) => Math.sin(i * 0.7) * 4,
        rotation: (i) => (i % 2 === 0 ? -2.5 : 2.5),
      },
      {
        x: 0,
        y: 0,
        rotation: 0,
        duration: 0.55,
        stagger: { each: 0.018, from: "start" },
        ease: "sine.out",
        clearProps: "transform",
      }
    );
  };

  return (
    <Tag
      ref={containerRef}
      className={`${styles["whirlwind-text"]} ${className}`}
      onMouseEnter={handleMouseEnter}
    >
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span className={styles["whirlwind-word"]}>{word}</span>
          {idx < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </Tag>
  );
}

export default WhirlwindText;
