import React, { useLayoutEffect, useRef } from 'react';
import { moveGlyph } from './amount-motion.js';

const places = [100000, 10000, 1000, 100, 10, 1];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function OrderTotal({ cents }) {
  const rubles = Math.floor(cents / 100);
  const digits = useRef(null);
  const previous = useRef(rubles);
  useLayoutEffect(() => {
    const direction = rubles < previous.current ? -1 : 1;
    const instant = previous.current === rubles || reducedMotion.matches;
    for (const [index, place] of places.entries()) {
      const value = rubles < place ? '' : String(Math.floor(rubles / place) % 10);
      const slot = digits.current.children[index];
      if (slot.dataset.value !== value) {
        // During repeated clicks only the latest departing digit should remain visible.
        for (const ghost of slot.querySelectorAll(':scope > :not([data-current])')) ghost.remove();
        moveGlyph(slot, value, direction, instant);
      }
    }
    previous.current = rubles;
  }, [rubles]);
  return <span className="izi-total" aria-hidden="true">
    <span className="izi-total-digits" ref={digits}>
      {places.map(place => <span className="izi-total-place" key={place}/>)}
    </span><span className="izi-total-cents">,{String(cents % 100).padStart(2, '0')} ₽</span>
  </span>;
}
