import { describe, expect, it } from 'vitest';
import { initialState, reduce, type WorldEvent, type WorldState } from '../../src/state/fsm';

const run = (s: WorldState, ...events: WorldEvent[]) => events.reduce(reduce, s);

describe('world FSM', () => {
  it('boot -> idle on ENTER', () => {
    expect(run(initialState('core'), { type: 'ENTER' }).mode).toBe('idle');
  });

  it('deep link to a project enters straight into detail', () => {
    const s = run(initialState('assembly', 'labgenie'), { type: 'ENTER' });
    expect(s).toMatchObject({ mode: 'detail', station: 'assembly', slug: 'labgenie' });
  });

  it('GO starts a transit and ARRIVE lands', () => {
    const s = run(initialState('core'), { type: 'ENTER' }, { type: 'GO', to: 'comms' });
    expect(s).toMatchObject({ mode: 'transit', target: 'comms' });
    expect(reduce(s, { type: 'ARRIVE' })).toMatchObject({
      mode: 'idle',
      station: 'comms',
      target: null,
    });
  });

  it('GO to the current station is a no-op', () => {
    const s = run(initialState('core'), { type: 'ENTER' });
    expect(reduce(s, { type: 'GO', to: 'core' })).toBe(s);
  });

  it('queues only the last destination requested during transit', () => {
    const s = run(
      initialState('core'),
      { type: 'ENTER' },
      { type: 'GO', to: 'comms' },
      { type: 'GO', to: 'archive' },
      { type: 'GO', to: 'schematics' },
      { type: 'ARRIVE' },
    );
    expect(s).toMatchObject({
      mode: 'transit',
      station: 'comms',
      target: 'schematics',
      queued: null,
    });
    expect(reduce(s, { type: 'ARRIVE' })).toMatchObject({ mode: 'idle', station: 'schematics' });
  });

  it('OPEN from another station flies to assembly then opens detail', () => {
    const s = run(initialState('core'), { type: 'ENTER' }, { type: 'OPEN', slug: 'labinv' });
    expect(s).toMatchObject({ mode: 'transit', target: 'assembly', slug: 'labinv' });
    expect(reduce(s, { type: 'ARRIVE' })).toMatchObject({ mode: 'detail', slug: 'labinv' });
  });

  it('BACK closes detail, then returns to core', () => {
    const detail = run(initialState('assembly', 'labinv'), { type: 'ENTER' });
    const idle = reduce(detail, { type: 'BACK' });
    expect(idle).toMatchObject({ mode: 'idle', station: 'assembly', slug: null });
    expect(reduce(idle, { type: 'BACK' })).toMatchObject({ mode: 'transit', target: 'core' });
  });

  it('BACK at core does nothing', () => {
    const s = run(initialState('core'), { type: 'ENTER' });
    expect(reduce(s, { type: 'BACK' })).toBe(s);
  });
});
