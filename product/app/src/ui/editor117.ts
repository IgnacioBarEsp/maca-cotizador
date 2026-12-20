import type { HomeLook117 } from './quoteHome117';

export type Kind117 =
  | 'back'
  | 'save'
  | 'menu'
  | 'option'
  | 'job'
  | 'size'
  | 'name'
  | 'rule'
  | 'price'
  | 'auto'
  | 'reason'
  | 'discount'
  | 'promo'
  | 'minus'
  | 'plus'
  | 'qty'
  | 'addLine'
  | 'newModel'
  | 'photo'
  | 'noPhoto'
  | 'client'
  | 'history'
  | 'channel'
  | 'description'
  | 'compare'
  | 'removeOpt'
  | 'book'
  | 'preview';

export type Editor117 = {
  sessionKey: string;
  workshop: string;
  proposal: string;
  options: readonly Option117[];
  active: string;
  job: string;
  clientName: string | null;
  channel: string;
  channels: readonly string[];
  promos?: readonly { id: string; name: string; pct: string }[];
  discounted?: boolean;
};

export type Line117 = {
  id: string;
  name: string;
  qty: string;
  detail: string;
  recipeName?: string;
  recipeDetail?: string;
};

export type Option117 = {
  id: string;
  name: string;
  sizeId: string | null;
  size: string;
  sizes: readonly { id: string | null; label: string }[];
  photo: string | null;
  retryPhoto?: () => void;
  attached: boolean;
  custom: boolean;
  cost: number;
  refs: readonly { id: string; label: string; cents: number }[];
  selected: string | null;
  price: string;
  manual: boolean;
  difference: string;
  reason: string;
  description: string;
  lines: readonly Line117[];
  final: number | null;
};

export type Event117 = {
  sessionKey: string;
  workshop: string;
  proposal: string;
  option: string;
  kind: Kind117;
  id?: string | null;
  value?: string;
};

export type EditorProps117 = {
  draft: Editor117;
  opt: Option117;
  look: HomeLook117;
  emit: (kind: Kind117, id?: string | null, value?: string) => void;
};

export function current117(draft: Editor117): Option117 | null {
  if (
    draft.sessionKey.trim().length === 0 ||
    draft.workshop.trim().length === 0 ||
    draft.proposal.trim().length === 0
  ) {
    return null;
  }

  if (draft.options.length < 1 || draft.options.length > 2) {
    return null;
  }

  const seen = new Set<string>();
  for (const option of draft.options) {
    if (option.id.trim().length === 0 || seen.has(option.id)) {
      return null;
    }
    seen.add(option.id);
  }

  if (draft.active.trim().length === 0) {
    return null;
  }

  return draft.options.find((option) => option.id === draft.active) ?? null;
}

function envelope117(draft: Editor117, kind: Kind117): Event117 {
  return {
    sessionKey: draft.sessionKey,
    workshop: draft.workshop,
    proposal: draft.proposal,
    option: draft.active,
    kind,
  };
}

export function event117(
  draft: Editor117,
  kind: Kind117,
  id?: string | null,
  value?: string,
): Event117 | null {
  const opt = current117(draft);
  if (opt === null) {
    return null;
  }

  const base = envelope117(draft, kind);

  switch (kind) {
    case 'option': {
      if (typeof id !== 'string') {
        return null;
      }
      if (!draft.options.some((option) => option.id === id)) {
        return null;
      }
      return { ...base, id };
    }

    case 'rule': {
      if (typeof id !== 'string') {
        return null;
      }
      if (!opt.refs.some((ref) => ref.id === id)) {
        return null;
      }
      return { ...base, id };
    }

    case 'size': {
      if (id === null) {
        return opt.sizes.some((size) => size.id === null) ? { ...base, id: null } : null;
      }
      if (typeof id !== 'string') {
        return null;
      }
      if (!opt.sizes.some((size) => size.id === id)) {
        return null;
      }
      return { ...base, id };
    }

    case 'channel': {
      if (typeof id !== 'string') {
        return null;
      }
      if (!draft.channels.includes(id)) {
        return null;
      }
      return { ...base, id };
    }

    case 'minus':
    case 'plus': {
      if (typeof id !== 'string') {
        return null;
      }
      if (!opt.lines.some((line) => line.id === id)) {
        return null;
      }
      return { ...base, id };
    }

    case 'qty': {
      if (typeof id !== 'string' || typeof value !== 'string') {
        return null;
      }
      if (!opt.lines.some((line) => line.id === id)) {
        return null;
      }
      return { ...base, id, value };
    }

    case 'job':
    case 'name':
    case 'price':
    case 'reason':
    case 'description': {
      if (typeof value !== 'string') {
        return null;
      }
      return { ...base, value };
    }

    case 'compare': {
      if (draft.options.length !== 1) {
        return null;
      }
      return base;
    }

    case 'removeOpt': {
      if (draft.options.length !== 2) {
        return null;
      }
      return base;
    }

    case 'back':
    case 'save':
    case 'menu':
    case 'auto':
    case 'discount':
    case 'addLine':
    case 'newModel':
    case 'photo':
    case 'noPhoto':
    case 'client':
    case 'history':
    case 'preview':
      return base;

    // #597 · «Apartar» lleva la opción tal como la nombra el borrador, para que Apartar diga cuál se aparta.
    case 'book':
      return typeof value === 'string' && value.trim() !== '' ? { ...base, value } : base;

    case 'promo': {
      if (id != null && (draft.promos ?? []).some((promo) => promo.id === id)) {
        return { ...base, id };
      }
      return null;
    }

    default:
      return null;
  }
}
