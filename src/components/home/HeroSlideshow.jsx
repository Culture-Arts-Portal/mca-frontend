import { useEffect, useRef, useState } from "react";
import { SLIDES } from "./heritage";

const INTERVAL = 7000; // ms per photo

// Photos from different ceremonies, fading from one to the next.
// Accessible: it pauses on hover or keyboard focus, has a pause button (WCAG 2.2.2), and
// doesn't move at all for people who ask their device for reduced motion.
export default function HeroSlideshow() {
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // index: the photo showing. seen: photos to load (the current one and the next), so the
  // page doesn't download every photo at once.
  const [{ index, seen }, setShow] = useState({ index: 0, seen: new Set([0, 1]) });
  const [paused, setPaused] = useState(Boolean(reduceMotion));
  const [hovering, setHovering] = useState(false);
  const timer = useRef(null);

  function goTo(i) {
    setShow((prev) => ({ index: i, seen: new Set([...prev.seen, i, (i + 1) % SLIDES.length]) }));
  }

  useEffect(() => {
    if (paused || hovering) return undefined;
    timer.current = setTimeout(() => goTo((index + 1) % SLIDES.length), INTERVAL);
    return () => clearTimeout(timer.current);
  }, [index, paused, hovering]);

  const slide = SLIDES[index];

  return (
    <div
      className="hero-show"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
      aria-roledescription="carousel"
      aria-label="Zambian ceremonies"
    >
      <div className="hero-show__frame">
        {SLIDES.map((s, i) => (
          <img
            key={s.id}
            className={i === index ? "hero-show__img is-on" : "hero-show__img"}
            src={seen.has(i) ? s.small : undefined}
            srcSet={seen.has(i) ? `${s.small} 800w, ${s.large} 1400w` : undefined}
            sizes="(max-width: 860px) 100vw, 60vw"
            alt={i === index ? s.alt : ""}
            aria-hidden={i !== index}
            style={{ objectPosition: s.focus }}
            loading={i === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        ))}
      </div>

      <div className="hero-show__bar">
        <p className="hero-show__caption" aria-live={paused ? "polite" : "off"}>
          <strong>{slide.ceremony}</strong>
          <span>{slide.people}, {slide.province}</span>
        </p>
        <div className="hero-show__controls">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={i === index ? "hero-show__dot is-on" : "hero-show__dot"}
              aria-label={`Show ${s.ceremony}`}
              aria-current={i === index}
              onClick={() => goTo(i)}
            />
          ))}
          <button
            type="button"
            className="hero-show__pause"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play the photos" : "Pause the photos"}
          >
            {paused ? (
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor" /></svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z" fill="currentColor" /></svg>
            )}
          </button>
        </div>
      </div>
      <p className="hero-show__credit">
        Photo: <a href={slide.source} target="_blank" rel="noreferrer">{slide.photographer}</a>,{" "}
        <a href={slide.licenseUrl} target="_blank" rel="noreferrer">{slide.license}</a>, via Wikimedia Commons
      </p>
    </div>
  );
}
