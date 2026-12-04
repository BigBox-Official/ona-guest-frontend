'use client';

import type { ReactNode } from 'react';
import { DIETS, DIET_LABEL, emptyDiet, type Diet, type DietState, type Draft } from './model';

const focusSoon = (fn: () => HTMLElement | null) => requestAnimationFrame(() => fn()?.focus());

/** Who's coming: numbered guests inside the plus-one limit, each Adult or Child with a full name. */
export function GuestsStep({
  draft, allowance, set, error,
}: { draft: Draft; allowance: number; set: (p: Partial<Draft>) => void; error: ReactNode }) {
  const { guests } = draft;
  const left = allowance - guests.length;
  const hint = allowance === 1 ? 'You can bring 1 guest.' : `You can bring up to ${allowance} guests.`;

  function remove(i: number) {
    // Dietary choices follow their person: shift the ones after the removed guest up by one.
    const diet: Record<string, DietState> = { ...(draft.diet.you ? { you: draft.diet.you } : {}) };
    guests.forEach((_, j) => {
      if (j === i) return;
      const to = j > i ? j - 1 : j;
      if (draft.diet[`g${j}`]) diet[`g${to}`] = draft.diet[`g${j}`];
    });
    set({ guests: guests.filter((_, j) => j !== i), diet });
    focusSoon(() => document.getElementById('add-guest'));
  }

  return (
    <fieldset className="step" tabIndex={-1}>
      <legend>Who&apos;s coming?</legend>
      <p className="hint">{hint}</p>
      <div className="person">
        <div className="person-head"><b>{draft.name || 'You'}</b><span className="step-count">You</span></div>
      </div>
      <div className="stack">
        {guests.map((g, i) => (
          <div className="person" key={i}>
            <div className="person-head">
              <span className="guest-no">Guest {i + 1}</span>
              <div className="seg" role="group" aria-label={`Guest ${i + 1} age`}>
                {(['adult', 'child'] as const).map((t) => (
                  <button
                    key={t} type="button" aria-pressed={g.type === t}
                    onClick={() => set({ guests: guests.map((x, j) => (j === i ? { ...x, type: t } : x)) })}
                  >
                    {t === 'adult' ? 'Adult' : 'Child'}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor={`g-name-${i}`}>Guest&apos;s full name</label>
              <input
                className="input" id={`g-name-${i}`} autoComplete="off" maxLength={120} value={g.name}
                placeholder="So we can write their place card"
                onChange={(e) => set({ guests: guests.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
              />
            </div>
            <button type="button" className="link-btn" onClick={() => remove(i)}>Remove guest</button>
          </div>
        ))}
      </div>
      {left > 0 && (
        <button
          type="button" className="add-guest" id="add-guest"
          onClick={() => {
            set({ guests: [...guests, { name: '', type: 'adult' }] });
            focusSoon(() => document.getElementById(`g-name-${guests.length}`));
          }}
        >
          {guests.length ? `+ Add another guest (${left} left)` : '+ Add a guest'}
        </button>
      )}
      {error}
    </fieldset>
  );
}

const dietText = (d: DietState) => [...d.tags.map((t) => DIET_LABEL.get(t) ?? t), d.other].filter(Boolean);

/** Dietary needs: one collapsed row per person, "No dietary needs" until they add something. */
export function DietStep({ draft, set }: { draft: Draft; set: (p: Partial<Draft>) => void }) {
  const people = [
    { key: 'you', name: draft.name || 'You' },
    ...draft.guests.map((g, i) => ({ key: `g${i}`, name: g.name || `Guest ${i + 1}` })),
  ];
  const update = (key: string, patch: Partial<DietState>) =>
    set({ diet: { ...draft.diet, [key]: { ...(draft.diet[key] ?? emptyDiet()), ...patch } } });

  return (
    <fieldset className="step" tabIndex={-1}>
      <legend>Any dietary needs?</legend>
      <p className="hint">Only add something if it applies. Everyone else is set to “No dietary needs”.</p>
      <div className="stack">
        {people.map(({ key, name }) => {
          const d = draft.diet[key] ?? emptyDiet();
          const all = dietText(d);
          return (
            <div className="person" key={key}>
              <div className="diet-row">
                <div>
                  <b>{name}</b>
                  <span className={`diet-val${all.length ? ' has' : ''}`}>{all.length ? all.join(', ') : 'No dietary needs'}</span>
                </div>
                <button
                  type="button" className="btn ghost tiny" aria-expanded={d.open} aria-controls={`dc-${key}`}
                  onClick={() => update(key, { open: !d.open })}
                >
                  {d.open ? 'Done' : all.length ? 'Edit' : 'Add'}
                </button>
              </div>
              <div id={`dc-${key}`} className="stack" hidden={!d.open}>
                <div className="chips" role="group" aria-label={`Dietary needs for ${name}`}>
                  {DIETS.map(([value, label]) => (
                    <button
                      key={value} type="button" className="chip" aria-pressed={d.tags.includes(value)}
                      onClick={() => update(key, { tags: d.tags.includes(value) ? d.tags.filter((x: Diet) => x !== value) : [...d.tags, value] })}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button" className="chip" aria-pressed={d.otherOpen || Boolean(d.other)}
                    onClick={() => {
                      update(key, { otherOpen: !d.otherOpen, ...(d.otherOpen ? { other: '' } : {}) });
                      if (!d.otherOpen) focusSoon(() => document.getElementById(`o-${key}`));
                    }}
                  >
                    Other…
                  </button>
                </div>
                {(d.otherOpen || d.other) && (
                  <div className="field">
                    <label htmlFor={`o-${key}`}>Tell us more</label>
                    <input
                      className="input" id={`o-${key}`} maxLength={300} value={d.other}
                      placeholder="e.g. no pork, allergic to sesame" onChange={(e) => update(key, { other: e.target.value })}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
