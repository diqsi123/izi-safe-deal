// Keep each decimal place independent so that 500 → 501 moves just the units.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const easeOut = 'cubic-bezier(.22,.8,.25,1)';

export function moveGlyph(slot, character, direction, instant) {
  if (slot.dataset.value === character) return;
  slot.dataset.value = character;
  slot.classList.toggle('occupied', Boolean(character));

  const previous = slot.querySelector('[data-current]');
  if (previous) {
    previous.removeAttribute('data-current');
    if (instant) previous.remove();
    else {
      // A second keystroke can arrive before the incoming glyph has settled.
      const { transform, opacity } = getComputedStyle(previous);
      previous.getAnimations().forEach(animation => animation.cancel());
      const exit = previous.animate([
        { transform, opacity },
        { transform: 'translateY(' + (-direction * 70) + '%)', opacity: 0 },
      ], { duration: 160, easing: 'ease-in', fill: 'forwards' });
      exit.finished.then(() => previous.remove(), () => previous.remove());
    }
  }
  if (!character) return;

  const glyph = document.createElement('span');
  glyph.dataset.current = '';
  glyph.textContent = character;
  slot.append(glyph);
  if (!instant) glyph.animate([
    { transform: 'translateY(' + (direction * 78) + '%)', opacity: .15 },
    { transform: 'translateY(0)', opacity: 1 },
  ], { duration: 285, easing: easeOut });
}

export function createPriceMotion(total, initial) {
  const suffix = total.closest('.steam-price');
  const slots = [];
  const digits = document.createElement('span');
  digits.className = 'steam-digits';
  total.replaceChildren(digits, document.createTextNode(' ₽'));
  // The maximum accepted amount has five digits.
  for (let place = 4; place >= 0; place--) {
    const slot = document.createElement('span');
    slot.className = 'steam-digit';
    digits.append(slot);
    slots[place] = slot;
    if (place === 3) {
      const space = document.createElement('span');
      space.className = 'steam-group-space';
      space.textContent = ' ';
      digits.append(space);
    }
  }
  const separator = digits.querySelector('.steam-group-space');
  let last = initial;

  function set(next, instant = false) {
    const visible = next !== null;
    const value = visible ? String(next) : '';
    const direction = visible && next < last ? -1 : 1;
    suffix.classList.toggle('steam-price-visible', visible);
    separator.classList.toggle('occupied', value.length > 3);
    slots.forEach((slot, place) => {
      moveGlyph(slot, value.at(-place - 1) ?? '', direction, instant || reducedMotion.matches);
    });
    last = next ?? 0;
  }

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    for (const animation of total.getAnimations({ subtree: true })) animation.finish();
  });
  set(initial, true);
  return set;
}

// The mirror shares the input's grid cell and font. The native input owns the
// value, selection and caret throughout, including while a new digit appears.
export function createInputMotion(input, mirror) {
  let animation;
  let previous = input.value;
  function settle() {
    animation?.cancel();
    animation = undefined;
    mirror.parentElement.classList.remove('steam-input-moving');
    mirror.textContent = input.value || '0';
  }

  input.addEventListener('select', () => {
    if (input.selectionStart !== input.selectionEnd) settle();
  });
  reducedMotion.addEventListener('change', settle);

  return () => {
    const next = input.value;
    if (next === previous) return;
    const before = previous;
    previous = next;
    settle();
    if (!next || reducedMotion.matches) return;

    let start = 0;
    while (start < before.length && start < next.length && before[start] === next[start]) start++;
    let end = next.length;
    let oldEnd = before.length;
    while (end > start && oldEnd > start && before[oldEnd - 1] === next[end - 1]) {
      end--;
      oldEnd--;
    }
    // On deletion the remaining neighbor settles gently into its new position.
    if (start === end) {
      start = Math.max(0, Math.min(start, next.length - 1));
      end = start + 1;
    }
    const changed = document.createElement('span');
    changed.className = 'steam-input-change';
    changed.textContent = next.slice(start, end);
    mirror.replaceChildren(next.slice(0, start), changed, next.slice(end));
    mirror.parentElement.classList.add('steam-input-moving');
    const incoming = changed.animate([
      { transform: 'translateY(' + (next.length < before.length ? '-.2em' : '.28em') + ')', opacity: .45 },
      { transform: 'translateY(0)', opacity: 1 },
    ], { duration: 190, easing: easeOut });
    animation = incoming;
    incoming.finished.then(() => { if (animation === incoming) settle(); }, () => {});
  };
}
