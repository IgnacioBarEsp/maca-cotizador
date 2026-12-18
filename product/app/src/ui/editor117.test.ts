import { describe, it, expect } from 'vitest'
import { current117, event117 } from './editor117'
import type { Editor117, Event117, Kind117, Option117 } from './editor117'

function option(overrides: Partial<Option117> = {}): Option117 {
  return {
    id: 'opt-a',
    name: 'Cornisa',
    sizeId: 's1',
    size: 'Small',
    sizes: [
      { id: null, label: 'No size' },
      { id: 's1', label: 'Small' },
      { id: 's2', label: 'Large' },
    ],
    photo: null,
    attached: false,
    custom: false,
    cost: 1200,
    refs: [
      { id: 'ref-a', label: 'Ref A', cents: 1200 },
      { id: 'ref-b', label: 'Ref B', cents: 1500 },
    ],
    selected: 'ref-a',
    price: '12.00',
    manual: false,
    difference: '0.00',
    reason: '',
    description: '',
    lines: [
      { id: 'ln-a', name: 'Base', qty: '1', detail: 'x' },
      { id: 'ln-b', name: 'Top', qty: '2', detail: 'y' },
    ],
    final: null,
    ...overrides,
  }
}

function makeDraft(options: readonly Option117[], active: string): Editor117 {
  return {
    sessionKey: 'sess-1',
    workshop: 'ws-1',
    proposal: 'prop-1',
    options,
    active,
    job: 'job-1',
    clientName: 'Ana',
    channel: 'email',
    channels: ['email', 'whatsapp', 'phone'],
  }
}

function envelope(source: Editor117, kind: Kind117): Omit<Event117, 'id' | 'value'> {
  return {
    sessionKey: source.sessionKey,
    workshop: source.workshop,
    proposal: source.proposal,
    option: source.active,
    kind,
  }
}

const first = option({ photo: 'file:///private/editor.jpg' })
const second = option({ id: 'opt-b', name: 'Second', selected: 'ref-b' })
const draft = makeDraft([first, second], first.id)
const single = makeDraft([first], first.id)

describe('editor117', () => {
  it('returns null for variable sized options when size is null', () => {
    const sized = option({ sizes: [{ id: 's1', label: 'Small' }] });
    expect(event117(makeDraft([sized], sized.id), 'size', null)).toBeNull();
  });
  it('returns the active option and envelopes string inputs', () => {
    expect(current117(draft)).toEqual(first)
    expect(current117(single)).toEqual(first)
    expect(event117(draft, 'price', undefined, '19.90')).toEqual({
      ...envelope(draft, 'price'),
      value: '19.90',
    })
    expect(event117(draft, 'job', null, 'job-2')).toEqual({
      ...envelope(draft, 'job'),
      value: 'job-2',
    })
  })

  it('rejects stale active and membership ids', () => {
    const staleActive: Editor117 = { ...draft, active: 'opt-gone' }
    expect(current117(staleActive)).toBeNull()
    expect(event117(staleActive, 'back')).toBeNull()
    expect(event117({ ...draft, sessionKey: '   ' }, 'back')).toBeNull()
    expect(event117(draft, 'option', 'opt-gone')).toBeNull()
    expect(event117(draft, 'rule', 'ref-gone')).toBeNull()
    expect(event117(draft, 'size', 'size-gone')).toBeNull()
    expect(event117(draft, 'qty', 'line-gone')).toBeNull()
    expect(event117(draft, 'minus', 'line-gone')).toBeNull()
    expect(event117(draft, 'plus', 'line-gone')).toBeNull()
  })

  it('isolates option selection from the active option envelope', () => {
    const selected = event117(draft, 'option', 'opt-b')
    expect(selected).toEqual({ ...envelope(draft, 'option'), id: 'opt-b' })
    expect(selected?.option).toBe('opt-a')
    expect(draft.active).toBe('opt-a')
    expect(current117(draft)?.id).toBe('opt-a')
  })

  it('never puts photo URIs in events', () => {
    const noPhoto = event117(draft, 'noPhoto', undefined, 'file:///private/remove.jpg')
    const photo = event117(draft, 'photo', undefined, 'file:///private/incoming.jpg')
    expect(noPhoto?.kind).toBe('noPhoto')
    expect(photo?.kind).toBe('photo')
    expect(photo).not.toBeNull()
    expect(JSON.stringify([noPhoto, photo])).not.toContain('file:///')
  })

  it('accepts a null size id and a real size id', () => {
    const nullSizedFirst = option({ sizeId: null })
    const nullDraft = makeDraft([nullSizedFirst, second], nullSizedFirst.id)
    expect(current117(nullDraft)?.sizeId).toBeNull()
    expect(event117(nullDraft, 'size', null)).toEqual({
      ...envelope(nullDraft, 'size'),
      id: null,
    })
    expect(event117(nullDraft, 'size', 's2')).toEqual({
      ...envelope(nullDraft, 'size'),
      id: 's2',
    })
  })

  it('allows compare only with one option and removeOpt only with two', () => {
    expect(event117(draft, 'compare')).toBeNull()
    expect(event117(single, 'compare')).toEqual(envelope(single, 'compare'))
    expect(event117(single, 'removeOpt')).toBeNull()
    expect(event117(draft, 'removeOpt')).toEqual(envelope(draft, 'removeOpt'))
  })

  it('validates channel values as ids', () => {
    expect(event117(draft, 'channel', 'whatsapp')).toEqual({
      ...envelope(draft, 'channel'),
      id: 'whatsapp',
    })
    expect(event117(draft, 'channel', 'fax')).toBeNull()
    expect(event117(draft, 'channel', null)).toBeNull()
  })

  it('keeps line ids for rule and quantity controls without mutating the draft', () => {
    const before = JSON.stringify(draft)
    expect(event117(draft, 'rule', 'ref-b')).toEqual({
      ...envelope(draft, 'rule'),
      id: 'ref-b',
    })
    expect(event117(draft, 'qty', 'ln-a', '3')).toEqual({
      ...envelope(draft, 'qty'),
      id: 'ln-a',
      value: '3',
    })
    expect(event117(draft, 'minus', 'ln-a')).toEqual({
      ...envelope(draft, 'minus'),
      id: 'ln-a',
    })
    expect(event117(draft, 'plus', 'ln-b')).toEqual({
      ...envelope(draft, 'plus'),
      id: 'ln-b',
    })
    expect(event117(draft, 'back')).toEqual(envelope(draft, 'back'))
    expect(JSON.stringify(draft)).toBe(before)
  })
})
