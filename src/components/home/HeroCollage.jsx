import { useEffect, useRef, useState } from "react";
import { TILES } from "./heritage";

const PHOTO_TIME = 3000; // ms: each tile shows a photo for 3 seconds
// The tiles take turns, so a different tile changes every 750 ms and they never all switch at once.
const STEP = PHOTO_TIME / TILES.length;

// A collage of Zambian art forms: ceremony and dance, music, crafts, painting and sculpture.
// Each tile changes every 3 seconds, staggered so only one tile changes at a time.
// Accessible: pauses on hover or keyboard focus, has a pause button (WCAG 2.2.2), and stays still
// for people who ask their device for reduced motion.
export default function HeroCollage() {
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // shown[t] = which photo tile t is showing. turn = the next tile to change.
  const [{ shown }, setState] = useState({ shown: TILES.map(() => 0), turn: 0 });
  const [paused, setPaused] = useState(Boolean(reduceMotion));
  const [hovering, setHovering] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    if (paused || hovering) return undefined;
    timer.current = setTimeout(() => {
      setState((prev) => {
        const t = prev.turn;
        const next = [...prev.shown];
        next[t] = (next[t] + 1) % TILES[t].photos.length;
        return { shown: next, turn: (t + 1) % TILES.length };
      });
    }, STEP);
    return () => clearTimeout(timer.current);
  }, [shown, paused, hovering]);

  const visible = TILES.map((tile, t) => tile.photos[shown[t]]);
  const credits = [...new Map(visible.map((p) => [p.photographer, p])).values()];

  return (
    <div
      className="collage"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
    >
      <ul className="collage__grid" aria-label="Zambian arts and culture">
        {TILES.map((tile, t) => {
          const current = tile.photos[shown[t]];
          return (
            <li key={tile.id} className={`collage__tile collage__tile--${tile.id}`}>
              {tile.photos.map((p, i) => (
                <img
                  key={p.src}
                  className={i === shown[t] ? "collage__img is-on" : "collage__img"}
                  src={p.src}
                  srcSet={p.srcLarge ? `${p.src} 800w, ${p.srcLarge} 1400w` : undefined}
                  sizes={p.srcLarge ? "(max-width: 860px) 100vw, 55vw" : undefined}
                  alt={i === shown[t] ? p.alt : ""}
                  aria-hidden={i !== shown[t]}
                  style={{ objectPosition: p.focus }}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
              ))}
              <p className="collage__label">
                <span className="collage__art"><span className="collage__art-long">{tile.art}</span><span className="collage__art-short">{tile.short}</span></span>
                <span className="collage__caption">{current.caption}</span>
              </p>
            </li>
          );
        })}
      </ul>
      <div className="collage__foot">
        <p className="collage__credit">
          Photos:{" "}
          {credits.map((p, i) => (
            <span key={p.photographer}>
              {i > 0 && ", "}
              <a href={p.source} target="_blank" rel="noreferrer">{p.photographer}</a>
            </span>
          ))}
          . CC BY-SA, via Wikimedia Commons.
        </p>
        <button
          type="button"
          className="collage__pause"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play the photos" : "Pause the photos"}
        >
          {paused ? (
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor" /></svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z" fill="currentColor" /></svg>
          )}
          <span>{paused ? "Play" : "Pause"}</span>
        </button>
      </div>
    </div>
  );
}
