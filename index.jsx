import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './base.css';
import './purchase.css';
import { CardMotion } from './CardMotion.jsx';
import { RollingPrice } from './OrderTotal.jsx';
import { ShieldMotion } from './ShieldMotion.jsx';

import { initialPacks, BestPack, PackagePicker, PackageSettings, price, rate } from './PackageSettings.jsx';

const stock = 1986;
const limit = 1000;
const formatPrice = new Intl.NumberFormat('ru-RU', {style: 'currency', currency: 'RUB'});
const formatCount = new Intl.NumberFormat('ru-RU');
const asset = name => './' + name;

function Icon({ name, size = 16 }) {
  return <img src={asset(name + '.svg')} width={size} height={size} alt="" />;
}

function QuantityStepper({ quantity, setQuantity }) {
  return (<div className="izi-stepper" role="group" aria-label="Количество товара">
      <button disabled={quantity <= 1} aria-label="Уменьшить количество" onClick={() => setQuantity(q => Math.max(1, q - 1))}><Icon name="minus"/></button>
      <output aria-live="polite" aria-atomic="true">{quantity}</output>
      <button disabled={quantity >= limit} aria-label="Увеличить количество" onClick={() => setQuantity(q => Math.min(limit, q + 1))}><Icon name="plus"/></button>
    </div>);
}

const safetyTerms = [
  ['payment-hold', 'Деньги у площадки', 'Продавец получит деньги после вашего подтверждения'],
  ['delivery-deadline', 'Выдача в срок', 'При задержке можно отменить сделку\nи вернуть деньги'],
  ['inspect-item', 'Тщательно провертье', 'После вашего подтверждения открыть\nспор с продавцом нельзя'],
  ['arbitration', 'Спор с арбитром', 'Откройте спор до конца срока проверки. Деньги заморозим до решения арбитра'],
];

function PurchasePanel() {
  const [quantity, setQuantity] = useState(1);
  const [safetyPressed, setSafetyPressed] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const dialog = useRef(null);
  const safetyButton = useRef(null);
  const pressedBackdrop = useRef(false);
  const [packageMode, setMode] = useState(() => new URLSearchParams(location.search).get('view') !== 'single');
  const [packs, setPacks] = useState(initialPacks);
  const [selectedId, select] = useState(initialPacks[0].id);
  const [topTag, setTopTag] = useState(true);
  const [packUnitPrice, setPackUnitPrice] = useState(true);
  const [singleUnitPrice, setSingleUnitPrice] = useState(false);
  const unitPrice = packageMode ? packUnitPrice : singleUnitPrice;
  const setUnitPrice = packageMode ? setPackUnitPrice : setSingleUnitPrice;
  const [hint, setHint] = useState(true);
  const [stockVisible, setStockVisible] = useState(true);
  const selected = packs.find(pack => pack.id === selectedId) ?? packs[0];
  const cents = packageMode ? selected.cents : quantity * 100;
  const total = formatPrice.format(cents / 100);
  const displayPrice = packageMode ? price(cents / 100) : total;

  function showSafety() {
    const panel = dialog.current;
    if (panel.open) return;
    panel.removeAttribute('data-closing');
    panel.showModal();
    panel.scrollTop = 0;
    setSafetyOpen(true);
  }

  useEffect(() => {
    if (new URLSearchParams(location.search).get('view') === 'safety') showSafety();
  }, []);

  function openSafety(event) {
    setSafetyPressed(false);
    dialog.current.toggleAttribute('data-instant', event.detail === 0);
    showSafety();
  }

  async function close(event) {
    const panel = dialog.current;
    if (!panel.open || panel.hasAttribute('data-closing')) return;
    if (event?.detail === 0) panel.setAttribute('data-instant', '');
    panel.setAttribute('data-closing', '');
    // Flush the new style so a close during entry picks up the reversing transitions.
    getComputedStyle(panel).opacity;
    await Promise.allSettled(panel.getAnimations().map(animation => animation.finished));
    if (panel.open && panel.hasAttribute('data-closing')) panel.close();
  }
  function onClose() {
    if (dialog.current.open) return;
    dialog.current.removeAttribute('data-closing');
    safetyButton.current?.focus({ preventScroll: true });
    setSafetyOpen(false);
  }

  return <main className="izi-purchase-demo">
    <div className="izi-playground">
    <CardMotion layout={JSON.stringify([packageMode, packs, topTag, unitPrice, hint, stockVisible])} className={topTag ? 'izi-order-shell top-tag' : 'izi-order-shell'}>
      {topTag && <div data-layout-key="tag" className="izi-tag-header"><Icon name="bolt"/>Моментальная выдача</div>}
      <div className={packageMode ? 'izi-order izi-order-pack' : 'izi-order'}>
      <div className="izi-order-body">
        {!topTag && <div data-layout-key="tag" className="izi-order-instant"><Icon name="bolt"/>Выдача сразу</div>}
        <div className="izi-price-header">
          <div data-layout-key="price" className="izi-order-price" style={{'--price-length': displayPrice.length}}>
            <RollingPrice value={cents} formatted={displayPrice}/>
          </div>
          {stockVisible && <div data-layout-key="stock" className="izi-order-stock">В наличии <span>{formatCount.format(stock)} шт.</span></div>}
        </div>
        {(packageMode || unitPrice) && <div className="izi-pack-meta">
          {packageMode && <strong data-layout-key="selected-count">{formatCount.format(selected.count)} шт.</strong>}
          {packageMode && unitPrice && <span aria-hidden="true">·</span>}
          {unitPrice && <span data-layout-key="unit-price" className="izi-rate"><RollingPrice value={packageMode ? cents / selected.count : 100}
            formatted={packageMode ? rate(selected) : price(1)}/><span>за штуку</span></span>}
        </div>}
        {packageMode && hint && <BestPack packs={packs} select={select}/>}
        <div data-layout-key="note" className="izi-order-note"><Icon name="record" size={20}/><span>Нужно включить запись экрана перед просмотром данных</span></div>
        {packageMode ? <PackagePicker packs={packs} selected={selected} select={select}/>
          : <div data-layout-key="stepper" className="izi-order-quantity">
          <div><strong>Количество</strong><small>До {formatCount.format(limit)} шт. за заказ</small></div>
          <QuantityStepper quantity={quantity} setQuantity={setQuantity}/>
        </div>}
        <button data-layout-key="buy" className="izi-order-buy izi-order-submit" aria-label={`Купить за ${total}`} type="button">
          <span className="izi-buy-verb" aria-hidden="true">Купить за</span><RollingPrice value={cents} formatted={total}/>
        </button>
      </div>
      <button data-layout-key="safety" className="izi-order-safe" ref={safetyButton} onClick={openSafety} aria-haspopup="dialog"
        data-pressed={safetyPressed || undefined}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          const button = event.currentTarget;
          if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
          setSafetyPressed(true);
        }}
        onPointerUp={() => setSafetyPressed(false)} onPointerCancel={() => setSafetyPressed(false)}
        onPointerLeave={() => setSafetyPressed(false)} onBlur={() => setSafetyPressed(false)}>
        <Icon name="shield"/><span>Безопасная сделка</span><Icon name="chevron"/>
      </button>
      </div>
    </CardMotion>

    <PackageSettings {...{packageMode,setMode,packs,setPacks,topTag,setTopTag,unitPrice,setUnitPrice,
      hint,setHint,stockVisible,setStockVisible,limit}}/>
    </div>

    <dialog ref={dialog} className="izi-safe-dialog" aria-labelledby="izi-dialog-title" aria-describedby="izi-dialog-summary"
      onClose={onClose}
      onPointerDown={event => { pressedBackdrop.current = event.target === event.currentTarget; }}
      onClick={event => { if (pressedBackdrop.current && event.target === event.currentTarget) close(event); }}>
      <section className="izi-safe-panel" tabIndex={-1} autoFocus>
        <ShieldMotion active={safetyOpen}/>
        <header className="izi-safe-heading">
          <h1 id="izi-dialog-title">Безопасная сделка</h1>
          <p id="izi-dialog-summary">Продавец получит оплату только после подтверждения получения товара</p>
        </header>
        <ul className="izi-safe-terms">
          {safetyTerms.map(([icon, title, description]) => <li key={icon}>
            <img src={asset(icon + '.svg')} width="20" height="20" alt=""/>
            <div><h2>{title}</h2><p>{description}</p></div>
          </li>)}
        </ul>
        <button type="button" className="izi-order-buy" onClick={close}>Понял, спасибо</button>
      </section>
    </dialog>
  </main>;
}

document.title = 'Покупка и безопасная сделка — IziMarket';
createRoot(document.getElementById('root')).render(<PurchasePanel/>);
