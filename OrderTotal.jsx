import React, { useLayoutEffect, useRef } from 'react';
import { moveGlyph } from './amount-motion.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function RollingPrice({ value, formatted }) {
  const row = useRef(null);
  const previous = useRef(value);
  const [integer, fraction = ''] = formatted.replace(/[^\d,]/g, '').split(',');
  const glyphs = [];
  for (let i = 0; i < integer.length; i++) {
    const place = integer.length - i - 1;
    glyphs.push(<span className="izi-money-digit" key={'i'+place} data-glyph={integer[i]}/>);
    if (place && place % 3 === 0) glyphs.push(<span key={'group'+place}> </span>);
  }
  if (fraction) glyphs.push(<span key="comma">,</span>);
  for (let i = 0; i < fraction.length; i++) {
    glyphs.push(<span className="izi-money-digit" key={'f'+i} data-glyph={fraction[i]}/>);
  }
  useLayoutEffect(() => {
    const instant = reducedMotion.matches || previous.current === value;
    const direction = value < previous.current ? -1 : 1;
    for (const slot of row.current.querySelectorAll('[data-glyph]')) {
      if (slot.dataset.glyph === slot.dataset.value) continue;
      for (const ghost of slot.querySelectorAll(':scope > :not([data-current])')) ghost.remove();
      moveGlyph(slot, slot.dataset.glyph, direction, instant);
    }
    previous.current = value;
  }, [value, formatted]);
  return <span className="izi-money">
    <span className="sr-only">{formatted}</span>
    <span ref={row} className="izi-money-row" aria-hidden="true">{glyphs}<span> ₽</span></span>
  </span>;
}
