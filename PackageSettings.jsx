import React, { useRef, useState } from 'react';

export const initialPacks = [
  { id: 1, count: 10, cents: 15000 },
  { id: 2, count: 25, cents: 30000 },
  { id: 3, count: 50, cents: 50000 },
];

const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
export const price = rubles => money.format(rubles);
const fractionalPrice = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 5,
});
export const rate = pack => {
  const rubles = pack.cents / (100 * pack.count);
  return rubles < 0.01 ? fractionalPrice.format(rubles) : price(rubles);
};
export function BestPack({ packs, select }) {
  // Compare integer cross-products so equal rates do not acquire a spurious discount.
  const cheapest = packs.reduce((best, pack) =>
    pack.cents * best.count < best.cents * pack.count ? pack : best);
  const hasSaving = packs.some(pack => pack.cents * cheapest.count > cheapest.cents * pack.count);
  if (!hasSaving) return null;
  return <div data-layout-key="saving" className="izi-best-pack">
    <svg className="izi-percent" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path fill="currentColor" fillRule="evenodd" d="
        M7.1 1.1Q8 .5 8.9 1.1L10.4 2.1L12.2 2.4Q13.4 2.6 13.6 3.8L13.9 5.6L14.9 7.1Q15.5 8 14.9 8.9
        L13.9 10.4L13.6 12.2Q13.4 13.4 12.2 13.6L10.4 13.9L8.9 14.9Q8 15.5 7.1 14.9
        L5.6 13.9L3.8 13.6Q2.6 13.4 2.4 12.2L2.1 10.4L1.1 8.9Q.5 8 1.1 7.1
        L2.1 5.6L2.4 3.8Q2.6 2.6 3.8 2.4L5.6 2.1Z
        M7.15 5.8a1.35 1.35 0 1 1-2.7 0 1.35 1.35 0 0 1 2.7 0Z
        M11.55 10.2a1.35 1.35 0 1 1-2.7 0 1.35 1.35 0 0 1 2.7 0Z
        M9.97 4.87a.82.82 0 0 1 1.16 1.16l-5.1 5.1a.82.82 0 0 1-1.16-1.16Z"/>
    </svg>
    <span><button type="button" onClick={() => select(cheapest.id)}>Выгоднее всего {cheapest.count} шт.</button>
      {' · '}{rate(cheapest)} за штуку</span>
  </div>;
}

export function PackagePicker({ packs, selected, select }) {
  return <div className="izi-pack-picker">
    <div data-layout-key="legend" className="izi-pack-legend">Количество</div>
    <div className="izi-pack-options" role="group" aria-label="Варианты продавца">
      {packs.map(pack => <button key={pack.id} data-layout-key={'pack-'+pack.id} aria-pressed={pack.id === selected.id}
        aria-label={pack.count + ' шт., ' + price(pack.cents / 100)}
        onClick={() => select(pack.id)}>{pack.count}</button>)}
    </div>

  </div>;
}

function Toggle({ label, value, change }) {
  return <label className="izi-config-toggle"><span>{label}</span>
    <input type="checkbox" role="switch" checked={value} onChange={e => change(e.target.checked)}/>
    <span className="izi-config-switch" aria-hidden="true"/>
  </label>;
}

function PackField({ label, value, decimal, validate, save }) {
  const [draft, setDraft] = useState(null);
  const shown = draft ?? String(value).replace('.', ',');
  const number = Number(shown.replace(',', '.'));
  const syntax = decimal ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/;
  const valid = syntax.test(shown) && validate(number);
  return <input aria-label={label} aria-invalid={!valid} inputMode={decimal ? 'decimal' : 'numeric'}
    value={shown} onChange={e => {
      const raw = e.target.value;
      setDraft(raw);
      const n = Number(raw.replace(',', '.'));
      if (syntax.test(raw) && validate(n)) save(n);
    }} onBlur={() => setDraft(null)} onKeyDown={e => {
      if (e.key === 'Enter') e.currentTarget.blur();
    }}/>;
}

export function PackageSettings({ packageMode, setMode, packs, setPacks, topTag, setTopTag,
  unitPrice, setUnitPrice, hint, setHint, stockVisible, setStockVisible, limit }) {
  const nextId = useRef(Math.max(...packs.map(pack => pack.id)) + 1);
  function update(id, values) {
    setPacks(items => items.map(item => item.id === id ? {...item, ...values} : item));
  }
  function addPack() {
    const id = nextId.current++;
    setPacks(items => {
      if (items.length >= 10) return items;
      const largest = items.reduce((a,b) => a.count > b.count ? a : b);
      let count = Math.min(limit, largest.count + 25);
      while (items.some(item => item.count === count)) count--;
      const cents = Math.min(99999999, Math.max(1, Math.round(largest.cents * count / largest.count)));
      return [...items, {id, count, cents}];
    });
  }
  return <aside className="izi-config" aria-label="Настройки карточки">
    <h2>Настройки карточки</h2>
    <span className="izi-config-label">Выбор количества</span>
    <div className="izi-config-mode" role="group" aria-label="Выбор количества">
      <button aria-pressed={!packageMode} onClick={() => setMode(false)}>Поштучно</button>
      <button aria-pressed={packageMode} onClick={() => setMode(true)}>Пакеты</button>
    </div>
    {packageMode && <>
      <section className="izi-config-packs">
        <h3>Пакеты продавца <span>{packs.length} / 10</span></h3>
        <div className="izi-config-row izi-config-columns" aria-hidden="true">
          <span>Количество</span><span>Цена пакета, ₽</span>
        </div>
        {packs.map((item,i) => <div className="izi-config-row" key={item.id}>
          <PackField label={'Количество в пакете ' + (i+1)} value={item.count}
            validate={n => n >= 1 && n <= limit && !packs.some(p => p.id !== item.id && p.count === n)}
            save={count => update(item.id, {count})}/>
          <PackField label={'Цена пакета ' + (i+1)} decimal value={item.cents / 100}
            validate={n => n > 0 && n <= 999999.99} save={n => update(item.id, {cents:Math.round(n*100)})}/>
          <button className="izi-config-remove" disabled={packs.length===1} aria-label={'Удалить пакет ' + (i+1)}
            onClick={() => setPacks(items => items.filter(p => p.id !== item.id))}>×</button>
        </div>)}
        <button className="izi-config-add" disabled={packs.length >= 10} onClick={addPack}>+ Добавить пакет</button>
      </section>
      <Toggle label="Подсказка о выгоде" value={hint} change={setHint}/>
    </>}
    <Toggle label="Цена за штуку" value={unitPrice} change={setUnitPrice}/>
    <Toggle label="Тег выдачи сверху" value={topTag} change={setTopTag}/>
    <Toggle label="Остаток в наличии" value={stockVisible} change={setStockVisible}/>
  </aside>;
}
