import React, { Component, createRef } from 'react';

const ease = 'cubic-bezier(.23,1,.32,1)';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Take the first measurement before React changes the DOM, including any in-flight motion.
export class CardMotion extends Component {
  root = createRef();
  animations = new Set();
  ghosts = new Map();

  componentDidMount() {
    reduced.addEventListener('change', this.stop);
    window.addEventListener('resize', this.stop);
  }

  componentWillUnmount() {
    reduced.removeEventListener('change', this.stop);
    window.removeEventListener('resize', this.stop);
    this.stop();
  }

  stop = () => {
    for (const animation of this.animations) animation.cancel();
    this.animations.clear();
    for (const ghost of this.ghosts.values()) ghost.remove();
    this.ghosts.clear();
  };

  rows() {
    return this.root.current.querySelectorAll('[data-layout-key]:not([data-ghost])');
  }

  getSnapshotBeforeUpdate(previous) {
    if (reduced.matches || previous.layout === this.props.layout) return null;
    const root = this.root.current;
    const origin = root.getBoundingClientRect();
    const items = new Map();
    const remember = (key, node) => {
      const box = node.getBoundingClientRect();
      items.set(key, { node, x:box.x-origin.x, y:box.y-origin.y, width:box.width,
        height:box.height, opacity:Number(getComputedStyle(node).opacity) });
    };
    for (const [key, ghost] of this.ghosts) remember(key, ghost);
    for (const node of this.rows()) remember(node.dataset.layoutKey, node);
    return { items, shellHeight:origin.height, cardBottom:root.querySelector('.izi-order').getBoundingClientRect().bottom-origin.y };
  }

  play(node, frames, duration, done) {
    const animation = node.animate(frames, {duration, easing:ease});
    this.animations.add(animation);
    animation.finished.then(() => {
      this.animations.delete(animation);
      done?.();
    }, () => this.animations.delete(animation));
  }

  componentDidUpdate(previous, state, before) {
    if (!before) return;
    this.stop();
    const root = this.root.current;
    const origin = root.getBoundingClientRect();
    const card = root.querySelector('.izi-order');
    const cardBox = card.getBoundingClientRect();
    const startHeight = before.cardBottom - (cardBox.top-origin.y);
    const positions = Array.from(this.rows(), node => [node, node.getBoundingClientRect()]);

    if (Math.abs(cardBox.height-startHeight) > .5) {
      this.play(card, [{height:startHeight+'px'}, {height:cardBox.height+'px'}], 200);
    }
    if (Math.abs(origin.height-before.shellHeight) > .5) {
      this.play(root, [{height:before.shellHeight+'px'}, {height:origin.height+'px'}], 200);
    }

    for (const [node, box] of positions) {
      const key = node.dataset.layoutKey;
      const old = before.items.get(key);
      before.items.delete(key);
      const dx = old ? old.x - (box.x-origin.x) : 0;
      const dy = old ? old.y - (box.y-origin.y) : 4;
      const opacity = old?.opacity ?? 0;
      if (Math.abs(dx)+Math.abs(dy) < .5 && opacity === 1) continue;
      this.play(node, [{translate:dx+'px '+dy+'px', opacity}, {translate:'0 0', opacity:1}], 200);
    }

    for (const [key, old] of before.items) {
      const ghost = old.node.cloneNode(true);
      ghost.inert = true;
      ghost.setAttribute('aria-hidden','true');
      ghost.dataset.ghost = '';
      ghost.removeAttribute('data-layout-key');
      // Package options normally receive their shape from the parent grid.
      if (key.startsWith('pack-')) ghost.classList.add('izi-option-ghost');
      Object.assign(ghost.style, {position:'absolute', left:old.x+'px', top:old.y+'px',
        width:old.width+'px', height:old.height+'px', margin:'0', pointerEvents:'none'});
      root.append(ghost);
      this.ghosts.set(key, ghost);
      this.play(ghost, [{opacity:old.opacity, translate:'0 0'}, {opacity:0, translate:'0 -3px'}], 105, () => {
        ghost.remove();
        this.ghosts.delete(key);
      });
    }
  }

  render() {
    return <section ref={this.root} className={this.props.className} aria-label="Покупка товара">{this.props.children}</section>;
  }
}
