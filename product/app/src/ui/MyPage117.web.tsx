import { useEffect, useRef, useState, type ReactElement } from 'react';
import {
  NOSOTRAS_SLOTS_117,
  glbPathOf117,
  isPageImageKey117,
  isSocialUrl117,
  normalizeSocialUrl117,
  nosotrasRowLabel117,
  visibleCount117,
  visibleCountLabel117,
  type NosotrasSlot117,
  type PagePost117,
  type PagePostKind117,
  type PagePriceMode117,
  type PageReview117,
} from '../../../shared/src/domain/page117';
import {
  choosePrices117,
  hidePrices117,
  priceButtons117,
  priceNeedsReview117,
  priceSelection117,
  priceStatus117,
  pausedRows117,
  publishesPrice117,
  showAllPrices117,
  type PriceAction117,
} from '../../../shared/src/domain/page-prices117';
import { resolveShowcase117, showcaseRowLabel117 } from '../../../shared/src/domain/public-page117';
import {
  resolveFeaturedReview118,
  reviewMeta118For,
  type PageMeta118,
  type PageReviewMeta118,
  type PageReviewSource118,
} from '../../../shared/src/domain/sidecars118';
import { formatMoney } from '../catalog/format';
import { MY_PAGE_COPY_117 } from '../page/myPageCopy117';
import { pageSaveError117, priceRows117 } from '../page/pageStore117';
import {
  PAGE_STALE_117,
  PageConflictError117,
  type MyPageProps117,
  type PageBouquet117,
  type PageChange117,
  type PageQuestion117,
  type PageSource117,
} from '../page/myPageTypes117';
import { purchaseStyle117 } from './purchaseStyle117';
import { myPageStyle117 } from './myPageStyle117';

type View117 = 'home' | 'ramos' | 'vitrina' | 'fotos' | 'resenas' | 'redes';
type DraftRamo117 = {
  kind: 'ramos';
  id: string;
  name: string;
  description: string;
  visible: boolean;
  visibilityDecided: boolean;
  photoKey: string | null;
};
type DraftFoto117 = { kind: 'fotos'; slot: NosotrasSlot117; key: string | null };
type DraftResena117 = {
  kind: 'resenas';
  id: string;
  key: string;
  alt: string;
  visible: boolean;
  isNew: boolean;
  source: PageReviewSource118 | '';
  quote: string;
  tag: string;
  background: string;
  featured: boolean;
};
type DraftPost117 = {
  kind: 'redes';
  id: string;
  postKind: PagePostKind117;
  title: string;
  text: string;
  url: string;
  photoKey: string | null;
  date: string;
  visible: boolean;
  isNew: boolean;
};
type Draft117 = DraftRamo117 | DraftFoto117 | DraftResena117 | DraftPost117;
type ConflictState117 = { change: PageChange117; question: PageQuestion117 };
type Toast117 = { text: string; undo?: () => void };

const SLOT_LABEL117: Record<NosotrasSlot117, string> = {
  'retrato-1': 'Retrato 1',
  'retrato-2': 'Retrato 2',
  'las-dos': 'Las dos',
  'taller-1': 'Taller 1',
  'taller-2': 'Taller 2',
  'taller-3': 'Taller 3',
  'taller-4': 'Taller 4',
};

const SECTION_TITLE117: Record<Exclude<View117, 'home'>, string> = {
  ramos: 'Ramos y precios',
  vitrina: 'Vitrina 3D',
  fotos: 'Fotos de Nosotras',
  resenas: 'Reseñas',
  redes: 'Blog y redes',
};

function formatDay117(day: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return day;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function escapeHtml117(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function postSource117(post: PagePost117): string {
  if (post.kind === 'blog') return 'Blog del taller';
  try {
    const host = new URL(post.url ?? '').hostname;
    if (host === 'www.instagram.com' || host === 'instagram.com') return 'Instagram';
    if (host === 'www.facebook.com' || host === 'facebook.com' || host === 'm.facebook.com') return 'Facebook';
  } catch {
    // Invalid links never reach a saved post; keep a neutral label while editing.
  }
  return 'Redes';
}

function defaultNewId117(): string {
  const raw = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return raw.slice(0, 64);
}

function ramoDraft117(b: PageBouquet117): DraftRamo117 {
  return {
    kind: 'ramos',
    id: b.id,
    name: b.name,
    description: b.description,
    visible: b.page.visible,
    visibilityDecided: false,
    photoKey: b.photoKey,
  };
}

function reviewDraft117(
  review: PageReview117,
  isNew: boolean,
  meta?: PageReviewMeta118,
  featured = false,
): DraftResena117 {
  return {
    kind: 'resenas',
    id: review.id,
    key: review.key,
    alt: review.alt,
    visible: review.visible,
    isNew,
    source: meta?.source ?? '',
    quote: meta?.quote ?? '',
    tag: meta?.tag ?? '',
    background: meta?.background ?? '',
    featured,
  };
}

function cleanReviewMeta117(draft: DraftResena117): PageReviewMeta118 {
  const out: PageReviewMeta118 = { id: draft.id, key: draft.key };
  if (draft.source !== '') out.source = draft.source;
  if (draft.quote.trim() !== '') out.quote = draft.quote.trim();
  if (draft.tag.trim() !== '') out.tag = draft.tag.trim();
  if (draft.background.trim() !== '') out.background = draft.background.trim();
  return out;
}

function postDraft117(post: PagePost117, isNew: boolean): DraftPost117 {
  return {
    kind: 'redes',
    id: post.id,
    postKind: post.kind,
    title: post.title,
    text: post.text ?? '',
    url: post.url ?? '',
    photoKey: post.photoKey ?? null,
    date: post.date,
    visible: post.visible,
    isNew,
  };
}

function previewHtml117(
  source: PageSource117,
  draft: Draft117 | null,
  photoUrls: ReadonlyMap<string, string>,
  view: View117 = 'home',
): string {
  const rows = priceRows117(source);
  const anyVisibleUnreviewed = source.bouquets.some((b) => b.page.visible && b.costUnreviewed);
  const photos = (key: string | null | undefined, alt: string): string => {
    if (!key) return '';
    const uri = photoUrls.get(key);
    return uri ? `<img src="${escapeHtml117(uri)}" alt="${escapeHtml117(alt)}">` : '';
  };
  const activeClass = (section: View117): string => (view === section ? ' active' : '');
  const ramos = source.bouquets
    .map((b) => {
      const visible = draft?.kind === 'ramos' && draft.id === b.id ? draft.visible : b.page.visible;
      if (!visible) return '';
      const name = draft?.kind === 'ramos' && draft.id === b.id ? draft.name : b.name;
      const description = draft?.kind === 'ramos' && draft.id === b.id ? draft.description : b.description;
      const price = b.page.price;
      const published =
        price &&
        publishesPrice117(
          source.page.prices,
          { visible: true, costUnreviewed: b.costUnreviewed, price },
          anyVisibleUnreviewed,
        );
      const from = published
        ? `<strong class="price">Desde ${escapeHtml117(formatMoney(Math.min(...Object.values(price.sizes))))} MXN</strong><small>Envío aparte</small>`
        : '';
      return `<article class="card">${photos(draft?.kind === 'ramos' && draft.id === b.id ? draft.photoKey : b.photoKey, name)}<h2>${escapeHtml117(name)}</h2><p>${escapeHtml117(description)}</p>${from}</article>`;
    })
    .join('');

  const nosotras = NOSOTRAS_SLOTS_117.map((slot) => {
    const key = draft?.kind === 'fotos' && draft.slot === slot ? draft.key : source.page.nosotras?.[slot];
    return `<figure>${photos(key, SLOT_LABEL117[slot])}<figcaption>${escapeHtml117(SLOT_LABEL117[slot])}</figcaption></figure>`;
  }).join('');

  let reviews = (source.page.reviews ?? []).map((review) => ({ ...review }));
  const effectiveMeta: PageMeta118 = {
    version: 1,
    ...(source.meta?.featuredReviewId === undefined ? {} : { featuredReviewId: source.meta.featuredReviewId }),
    reviews: (source.meta?.reviews ?? []).map((entry) => ({ ...entry })),
  };
  if (draft?.kind === 'resenas') {
    const found = reviews.findIndex((review) => review.id === draft.id);
    const next: PageReview117 = { id: draft.id, key: draft.key, alt: draft.alt, visible: draft.visible };
    if (found >= 0) reviews[found] = next;
    else reviews = [next, ...reviews];
    const metaAt = effectiveMeta.reviews.findIndex((entry) => entry.id === draft.id);
    const cleanMeta = cleanReviewMeta117(draft);
    if (metaAt >= 0) effectiveMeta.reviews[metaAt] = cleanMeta;
    else effectiveMeta.reviews.push(cleanMeta);
    if (draft.featured) effectiveMeta.featuredReviewId = draft.id;
    else if (effectiveMeta.featuredReviewId === draft.id) delete effectiveMeta.featuredReviewId;
  }
  const visibleReviews = reviews.filter((review) => review.visible && isPageImageKey117(review.key));
  const featuredId = resolveFeaturedReview118(visibleReviews, effectiveMeta);
  const labelSource = (value: PageReviewSource118 | undefined): string => {
    if (value === 'whatsapp') return 'WhatsApp';
    if (value === 'instagram') return 'Instagram';
    if (value === 'facebook') return 'Facebook';
    return 'Reseña';
  };
  const reviewCard = (review: PageReview117, featured: boolean): string => {
    const meta = reviewMeta118For(review, effectiveMeta);
    const style = meta?.background ? ` style="background:${escapeHtml117(meta.background)}"` : '';
    const quote = meta?.quote ? `<blockquote>${escapeHtml117(meta.quote)}</blockquote>` : '';
    const tag = meta?.tag ? `<span class="reviewTag">${escapeHtml117(meta.tag)}</span>` : '';
    const source = meta?.source ? `<small class="reviewSource">${escapeHtml117(labelSource(meta.source))}${featured ? ' · Reseña destacada' : ''}</small>` : '';
    return `<figure class="polaroid${featured ? ' featured' : ''}"${style}>${photos(review.key, review.alt)}${source}${quote}<figcaption>${escapeHtml117(meta?.tag ?? review.alt)}</figcaption>${tag}</figure>`;
  };
  const featuredReview = featuredId === null ? null : visibleReviews.find((review) => review.id === featuredId) ?? null;
  const otherReviews = visibleReviews.filter((review) => review.id !== featuredId);
  const reviewsHtml = featuredReview
    ? `${reviewCard(featuredReview, true)}<div class="deck">${otherReviews.map((review) => reviewCard(review, false)).join('')}</div>`
    : '<p>Pronto compartiremos más reseñas.</p>';

  let posts = source.posts.map((post) => ({ ...post }));
  if (draft?.kind === 'redes') {
    const found = posts.findIndex((post) => post.id === draft.id);
    const next: PagePost117 = {
      id: draft.id,
      kind: draft.postKind,
      title: draft.title,
      ...(draft.text.trim() ? { text: draft.text.trim() } : {}),
      date: draft.date,
      ...(draft.photoKey ? { photoKey: draft.photoKey } : {}),
      ...(draft.postKind === 'red' && draft.url.trim() ? { url: draft.url.trim() } : {}),
      visible: draft.visible,
    };
    if (found >= 0) posts[found] = next;
    else posts = [next, ...posts];
  }
  const postsHtml = posts
    .filter((post) => post.visible && post.title.trim())
    .map((post) => `<article class="card">${photos(post.photoKey, post.title)}<small>${escapeHtml117(postSource117(post))} · ${escapeHtml117(formatDay117(post.date))}</small><h2>${escapeHtml117(post.title)}</h2><p>${escapeHtml117(post.text ?? '')}</p></article>`)
    .join('');

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>MACA · Vista previa local</title><style>
:root{color-scheme:light}
body{margin:0;padding:20px;background:#fbf8f1;color:#183551;font:16px/1.5 system-ui,sans-serif}
header{padding-bottom:12px;border-bottom:1px solid #e1d9ca;margin-bottom:18px}
h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.2}
h1{font-size:2rem;margin:0} h2{margin:6px 0;font-size:1.35rem}
section{margin:22px 0;scroll-margin-top:12px;padding:10px;border-radius:12px;transition:background .18s}
section.active{background:#fff7e8;box-shadow:0 0 0 1px #e1d9ca}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px}
.card{border-top:1px solid #e3e2dc;padding-top:10px} img{max-width:100%;height:auto;border-radius:8px;display:block}
figure{margin:0} small,p,figcaption{color:#516173} .price{display:block;color:#183551;font-family:Georgia,serif;font-size:1.1rem}
.polaroid{max-width:340px;margin:0 auto 16px;padding:12px 12px 16px;border-radius:4px;background:#fffdf8;box-shadow:0 10px 24px -18px #183551;border:1px solid #e1d9ca}
.polaroid img{width:100%;border-radius:2px}.polaroid blockquote{margin:10px 0 6px;font-family:Georgia,serif;font-size:1.2rem;line-height:1.35}.polaroid figcaption{font-size:.9rem}
.polaroid.featured{transform:rotate(-.6deg)}.deck{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}.deck .polaroid{margin:0}
.reviewTag{display:inline-block;margin-top:6px;padding:3px 8px;border-radius:999px;background:#e9dcc7;color:#5b4022;font-size:.8rem;font-weight:600}
.reviewSource{display:block;margin-top:4px;font-weight:600;color:#286048}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
.polaroid img{object-fit:cover}
</style></head><body><header><h1>Mi página</h1></header>
<section data-preview-section="ramos" class="sectionRamos${activeClass('ramos')}"><h2>Ramos y precios</h2><div class="grid">${ramos || '<p>Pronto tendremos ramos para mostrar.</p>'}</div></section>
<section data-preview-section="vitrina" class="sectionVitrina${activeClass('vitrina')}"><h2>Vitrina 3D</h2><div class="grid">${showcasePreview117(source, draft, photos)}</div></section>
<section data-preview-section="nosotras" class="sectionNosotras${activeClass('fotos')}"><h2>Fotos de Nosotras</h2><div class="grid">${nosotras}</div></section>
<section data-preview-section="resenas" class="sectionResenas${activeClass('resenas')}"><h2>Reseñas</h2>${reviewsHtml}</section>
<section data-preview-section="redes" class="sectionRedes${activeClass('redes')}"><h2>Blog y redes</h2><div class="grid">${postsHtml || '<p>Aún no hay publicaciones aquí.</p>'}</div></section>
</body></html>`;
}

function showcasePreview117(
  source: PageSource117,
  draft: Draft117 | null,
  photos: (key: string | null | undefined, alt: string) => string,
): string {
  const visible = source.bouquets.filter((b) => {
    const shown = draft?.kind === 'ramos' && draft.id === b.id ? draft.visible : b.page.visible;
    return shown && b.page.glb;
  });
  const id = resolveShowcase117(visible.map((b) => ({ id: b.id, ...(b.page.glb ? { glb: b.page.glb } : {}) })), source.page.featuredModelId);
  const lead = visible.find((b) => b.id === id);
  return lead
    ? `<article class="card">${photos(lead.photoKey, lead.name)}<h2>${escapeHtml117(lead.name)}</h2><small>${escapeHtml117(showcaseRowLabel117(lead.name))} · ${escapeHtml117(MY_PAGE_COPY_117.modelLocal)}</small></article>`
    : '';
}

export function MyPage117(props: MyPageProps117) {
  const { canEdit, back } = props;
  const today = props.today ?? new Date().toISOString().slice(0, 10);
  const newId = props.newId ?? defaultNewId117;
  const photos = props.photos;

  const loadRef = useRef(props.load);
  loadRef.current = props.load;
  const saveRef = useRef(props.save);
  saveRef.current = props.save;
  const canEditRef = useRef(canEdit);
  canEditRef.current = canEdit;
  const previewRef = useRef(props.preview);
  previewRef.current = props.preview;
  const pendingEditRef = useRef<string | null>(props.editId ?? null);

  const aliveRef = useRef(true);
  const busyRef = useRef(false);
  const loadingRef = useRef(false);
  const loadSeq = useRef(0);

  const [source, setSource] = useState<PageSource117 | null>(null);
  const sourceRef = useRef<PageSource117 | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictState117 | null>(null);
  const [toast, setToast] = useState<Toast117 | null>(null);
  const toastRef = useRef<Toast117 | null>(null);
  toastRef.current = toast;

  const [view, setView] = useState<View117>('home');
  const [previewOpen, setPreviewOpen] = useState<boolean>(() => {
    try {
      return typeof sessionStorage === 'undefined' || sessionStorage.getItem('maca-mypage-preview118') !== '0';
    } catch {
      return true;
    }
  });
  const previewFrameRef = useRef<HTMLIFrameElement | null>(null);
  const [draft, setDraft] = useState<Draft117 | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  // Como v1.17 (#mpError): el error de validación del borrador va junto a «Guardar cambios» y recibe el foco cada vez.
  const [draftErrorTick, setDraftErrorTick] = useState(0);
  const draftErrorRef = useRef<HTMLDivElement | null>(null);
  const failDraft = (message: string): void => {
    setDraftError(message);
    setDraftErrorTick((tick) => tick + 1);
  };
  useEffect(() => {
    if (draftErrorTick > 0) draftErrorRef.current?.focus();
  }, [draftErrorTick]);
  const [group, setGroup] = useState<0 | 1 | 2>(0);
  const [showChooser, setShowChooser] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [glbModelId, setGlbModelId] = useState<string | null>(null);
  const [glbSlug, setGlbSlug] = useState('');
  const [photoUrls, setPhotoUrls] = useState<ReadonlyMap<string, string>>(() => new Map());
  const loadedPhotos = useRef(new Set<string>());
  const [glbMessage, setGlbMessage] = useState<string | null>(null);

  const applyNext = (next: PageSource117): void => {
    sourceRef.current = next;
    setSource(next);
  };

  async function loadScreen(): Promise<void> {
    if (busyRef.current) return;
    const seq = ++loadSeq.current;
    loadingRef.current = true;
    setLoading(true);
    setLoadError(null);
    setError(null);
    setConflict(null);
    setDraftError(null);
    try {
      const next = await loadRef.current();
      if (!aliveRef.current || seq !== loadSeq.current) return;
      applyNext(next);
      setToast(null);
      const pendingEdit = pendingEditRef.current;
      if (pendingEdit) {
        pendingEditRef.current = null;
        const target = next.bouquets.find((b) => b.id === pendingEdit);
        if (target) {
          setView('ramos');
          setDraft(ramoDraft117(target));
        }
      }
    } catch {
      if (!aliveRef.current || seq !== loadSeq.current) return;
      setLoadError('No se pudo abrir Mi página.');
    } finally {
      if (seq === loadSeq.current) {
        loadingRef.current = false;
        if (aliveRef.current) setLoading(false);
      }
    }
  }

  useEffect(() => {
    aliveRef.current = true;
    pendingEditRef.current = props.editId ?? null;
    void loadScreen();
    return () => {
      aliveRef.current = false;
      loadSeq.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast((current) => (current === toast ? null : current));
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const photoKeys = (() => {
    if (!source) return [] as string[];
    const keys = new Set<string>();
    for (const b of source.bouquets) if (b.photoKey) keys.add(b.photoKey);
    for (const key of Object.values(source.page.nosotras ?? {})) if (key) keys.add(key);
    for (const review of source.page.reviews ?? []) keys.add(review.key);
    for (const post of source.posts) if (post.photoKey) keys.add(post.photoKey);
    if (draft?.kind === 'ramos' && draft.photoKey) keys.add(draft.photoKey);
    if (draft?.kind === 'fotos' && draft.key) keys.add(draft.key);
    if (draft?.kind === 'resenas' && draft.key) keys.add(draft.key);
    if (draft?.kind === 'redes' && draft.photoKey) keys.add(draft.photoKey);
    for (const key of keys) if (!isPageImageKey117(key)) keys.delete(key);
    return [...keys].sort();
  })();
  const photoSignature = photoKeys.join('|');
  useEffect(() => {
    if (!photos) return;
    let cancelled = false;
    const pending = photoKeys.filter((key) => !loadedPhotos.current.has(key));
    if (pending.length === 0) return;
    for (const key of pending) {
      loadedPhotos.current.add(key);
      void photos.preview(key).then((url) => {
        if (cancelled || typeof url !== 'string' || url.length === 0) return;
        setPhotoUrls((prev) => {
          const next = new Map(prev);
          next.set(key, url);
          return next;
        });
      }).catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, photoSignature]);

  const nowIso = (): string => (props.now ? props.now() : new Date().toISOString());

  async function commit(change: PageChange117): Promise<boolean> {
    if (!canEditRef.current || busyRef.current || loadingRef.current) return false;
    const base = sourceRef.current;
    if (!base) return false;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setConflict(null);
    setDraftError(null);
    try {
      const next = await saveRef.current(base, change);
      if (!aliveRef.current) return false;
      applyNext(next);
      return true;
    } catch (caught) {
      if (!aliveRef.current) return false;
      if (caught instanceof PageConflictError117) {
        setConflict({ change, question: caught.question });
        return false;
      }
      setError(pageSaveError117(caught));
      return false;
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }

  async function keepTheirs(): Promise<void> {
    if (busyRef.current || !canEditRef.current) return;
    setConflict(null);
    setError(null);
    busyRef.current = true;
    setBusy(true);
    try {
      const next = await loadRef.current();
      if (!aliveRef.current) return;
      applyNext(next);
    } catch {
      if (aliveRef.current) setError(PAGE_STALE_117);
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }

  async function keepMine(): Promise<void> {
    const current = conflict;
    if (!current || busyRef.current || !canEditRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const latest = await loadRef.current();
      if (!aliveRef.current) return;
      sourceRef.current = latest;
      setSource(latest);
      const saved = await saveRef.current(latest, current.change);
      if (!aliveRef.current) return;
      applyNext(saved);
      setConflict(null);
    } catch (caught) {
      if (!aliveRef.current) return;
      if (caught instanceof PageConflictError117) {
        setConflict({ change: current.change, question: caught.question });
      } else {
        setError(pageSaveError117(caught));
      }
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }

  const preparedPhotos = (keys: string[]): ReadonlyMap<string, string> | undefined => {
    if (!photos) return undefined;
    const prepared = photos.prepare(keys.filter((key) => isPageImageKey117(key)));
    return prepared.size > 0 ? prepared : undefined;
  };

  async function pickPhotoKey(): Promise<string | null> {
    if (!photos) {
      setError('No se pudo abrir la foto.');
      return null;
    }
    try {
      const result = await photos.pick();
      if ('cancelled' in result) return null;
      if ('problem' in result) {
        setError(result.problem);
        return null;
      }
      if ('image' in result) {
        const key = photos.stage(result.image);
        loadedPhotos.current.delete(key);
        return key;
      }
    } catch {
      setError('No se pudo cargar la foto.');
    }
    return null;
  }

  useEffect(() => {
    if (!previewOpen) return;
    const frame = previewFrameRef.current;
    const contentWindow = (frame as unknown as { contentWindow?: Window | null } | null)?.contentWindow;
    if (!contentWindow) return;
    try {
      const section = view === 'home' ? 'ramos' : view === 'fotos' ? 'nosotras' : view;
      const target = contentWindow.document.querySelector(`[data-preview-section="${section}"]`);
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      target?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    } catch {
      // La vista previa es local y decorativa: si no se puede sincronizar, sigue mostrando el documento.
    }
  }, [view, previewOpen, draft, source]);

  const src = source;
  if (!src) {
    return (
      <div className="buy117 mpOwner" data-testid="mypage-page" data-workshop-screen="MyPage117" aria-busy={busy || loading}>
        <style>{purchaseStyle117 + myPageStyle117}</style>
        <div className="wrap">
          <header className="head">
            <button type="button" className="link back" onClick={back}>Volver</button>
            <h1>Mi página</h1>
          </header>
          {loadError ? (
            <div className="warn" role="alert">
              <span>{loadError}</span>{' '}
              <button type="button" className="link" disabled={loading || busy} onClick={() => { void loadScreen(); }}>
                Reintentar
              </button>
            </div>
          ) : (
            <p role="status">Cargando…</p>
          )}
        </div>
      </div>
    );
  }

  const rows = priceRows117(src);
  const priceMode = src.page.prices;
  const visibleBouquets = src.bouquets.filter((b) => b.page.visible);
  const showcaseId = resolveShowcase117(
    visibleBouquets.map((b) => ({
      id: b.id,
      ...(b.page.glb !== undefined ? { glb: b.page.glb } : {}),
    })),
    src.page.featuredModelId,
  );
  const showcaseLead = showcaseId === null ? undefined : visibleBouquets.find((b) => b.id === showcaseId);
  const reviews = src.page.reviews ?? [];
  const reviewCount = visibleCount117(reviews);
  const postCount = visibleCount117(src.posts);
  const ramoCount = visibleCount117(src.bouquets.map((b) => ({ visible: b.page.visible })));
  const filteredPosts = src.posts.filter((post) => (group === 0 ? true : group === 1 ? post.kind === 'blog' : post.kind === 'red'));
  const ro = !canEdit || busy || loading;
  const shownError = loadError ?? error;

  const openSection = (next: View117): void => {
    setDraft(null);
    setDraftError(null);
    setError(null);
    setGlbModelId(null);
    setGlbMessage(null);
    setView(next);
  };

  const goBack = (): void => {
    if (draft) {
      setDraft(null);
      setDraftError(null);
      return;
    }
    if (view !== 'home') {
      setView('home');
      setError(null);
      setGlbModelId(null);
      setGlbMessage(null);
      return;
    }
    back();
  };

  const openPreview = (): void => previewRef.current?.();

  const togglePreviewOpen = (): void => {
    setPreviewOpen((current) => {
      const next = !current;
      try {
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('maca-mypage-preview118', next ? '1' : '0');
      } catch {
        // Preferences de sesión no disponibles: conserva el estado en memoria.
      }
      return next;
    });
  };

  const pricePanel = (() => {
    const buttons = priceButtons117(priceMode, rows);
    const status = priceStatus117(priceMode, rows);
    const openChooser = (): void => {
      setChosen(priceSelection117(priceMode, rows, src.page.priceDecision));
      setShowChooser(true);
    };
    const apply = async (action: PriceAction117): Promise<void> => {
      const ok = await commit({
        kind: 'prices',
        mode: action.mode,
        ...(action.decision === undefined ? {} : { decision: action.decision }),
        prices: action.prices,
      });
      if (ok) setShowChooser(false);
    };
    const paused = pausedRows117(priceMode, rows);
    const anyVisibleUnreviewed = src.bouquets.some((b) => b.page.visible && b.costUnreviewed);
    const example = src.bouquets.find((b) => b.page.visible);
    const reviewCosts = async (): Promise<void> => {
      const ok = await commit({ kind: 'review-costs' });
      if (ok) setToast({ text: 'Costos revisados · vigentes por 72 horas' });
    };
    return (
      <section className="stack" aria-label="Precios «Desde»">
        <h2>Precios «Desde»</h2>
        <div className="mpPriceCards" role="group" aria-label="Modo de precios">
          {([
            ['off', 'Sin precios', 'Se ocultan todos los importes.'],
            ['all', 'Todos con «desde»', 'Cada ramo visible muestra su precio.'],
            ['some', 'Solo algunos', 'Tú eliges qué ramos muestran su precio.'],
          ] as const).map(([mode, title, detail]) => (
            <button
              key={mode}
              type="button"
              className={`mpPriceCard${priceMode === mode ? ' isOn' : ''}`}
              data-testid={`mypage-price-card-${mode}`}
              aria-pressed={priceMode === mode}
              disabled={ro}
              onClick={() => {
                if (mode === 'off') void apply(hidePrices117(src.page.priceDecision));
                else if (mode === 'all') void apply(showAllPrices117(rows, nowIso(), newId()));
                else openChooser();
              }}
            >
              <span className="mpPriceCardArt" aria-hidden="true"><i /><i /><i /></span>
              <strong>{title}</strong>
              <small>{detail}</small>
            </button>
          ))}
        </div>
        {example ? (
          <small className="mpPriceExample">
            Ejemplo: {example.name}
            {example.page.price && Object.keys(example.page.price.sizes).length > 0
              ? ` · Desde ${formatMoney(Math.min(...Object.values(example.page.price.sizes)))} MXN`
              : ' · Sin precio autorizado'}
          </small>
        ) : null}
        <div className="mpPriceRow">
          <p role="status" data-testid="mypage-price-status">{status}</p>
        </div>
        <small className="mpFieldHelp">La revisión de costos vale 72 horas; si vence, el precio se pausa.</small>
        {anyVisibleUnreviewed ? (
          <div className="mpCostNotice">
            <span>Hay costos por revisar o vencidos para los ramos visibles.</span>
            <div className="mpActions">
              <button
                type="button"
                className="btn light"
                data-testid="mypage-review-costs"
                disabled={ro}
                onClick={() => { void reviewCosts(); }}
              >
                Ya revisé los costos de hoy
              </button>
              {props.openMaterials ? (
                <button type="button" className="link" data-testid="mypage-open-materials" onClick={props.openMaterials}>
                  Ver Flores e insumos
                </button>
              ) : null}
            </div>
          </div>
        ) : paused.length > 0 ? (
          <p className="mpCostNotice" role="status">Precios en pausa por costos sin revisar.</p>
        ) : null}
        <div className="mpActions">
          {buttons.hide !== null ? (
            <button
              type="button"
              className="link"
              disabled={ro}
              onClick={() => { void apply(hidePrices117(src.page.priceDecision)); }}
            >
              {buttons.hide}
            </button>
          ) : null}
          <button
            type="button"
            className="btn light"
            data-testid="mypage-price-primary"
            disabled={ro}
            onClick={() => {
              if (buttons.primary === 'Revisar autorización') openChooser();
              else void apply(showAllPrices117(rows, nowIso(), newId()));
            }}
          >
            {buttons.primary}
          </button>
          <button
            type="button"
            className="link"
            data-testid="mypage-price-choose"
            disabled={ro}
            onClick={openChooser}
          >
            Elegir por ramo
          </button>
        </div>
        {showChooser ? (
          <div className="mpPriceChooser" data-testid="mypage-price-chooser">
            <p className="mpNote">Elige los ramos que muestran su precio.</p>
            {rows.map((row) => (
              <label key={row.id} className="mpChoice">
                <input
                  type="checkbox"
                  checked={chosen.includes(row.id)}
                  disabled={ro || !row.visible}
                  onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setChosen((prev) => (checked ? [...new Set([...prev, row.id])] : prev.filter((id) => id !== row.id)));
                  }}
                />
                <span>
                  {row.name}
                  {row.visible ? '' : ' · Oculto'}
                  {row.costUnreviewed ? ' · Costo por revisar' : ''}
                </span>
              </label>
            ))}
            <div className="mpActions">
              <button
                type="button"
                className="btn"
                disabled={ro}
                onClick={() => { void apply(choosePrices117(rows, chosen, nowIso(), newId())); }}
              >
                Aplicar selección
              </button>
              <button type="button" className="link" disabled={ro} onClick={() => setShowChooser(false)}>
                Cerrar
              </button>
            </div>
          </div>
        ) : null}
      </section>
    );
  })();

  const thumb = (key: string | null | undefined, alt: string, className = 'thumb') => {
    const uri = key && isPageImageKey117(key) ? photoUrls.get(key) : undefined;
    return uri
      ? <img className={`mpImg ${className}`} src={uri} alt={alt} />
      : <span className={`mpImg ${className} mpFallback`} aria-hidden="true" />;
  };

  const previewFrame = (): ReactElement => (
    <aside id="mpSide" className={`mpSide${previewOpen ? '' : ' isCollapsed'}`} aria-label="Vista previa local">
      <div className="mpStrip">
        <strong>Vista previa local</strong>
        <span className="mpStripActions">
          <button
            type="button"
            className="link mpPreviewToggle"
            data-testid="mypage-preview-toggle"
            aria-expanded={previewOpen}
            aria-controls="mpGlass"
            onClick={togglePreviewOpen}
          >
            {previewOpen ? 'Ocultar' : 'Mostrar'}
          </button>
          <button type="button" className="link" onClick={openPreview}>Ampliar</button>
        </span>
      </div>
      {previewOpen ? (
        <iframe
          ref={previewFrameRef}
          id="mpGlass"
          title="Vista previa local de MACA"
          sandbox="allow-same-origin"
          referrerPolicy="no-referrer"
          srcDoc={previewHtml117(src, draft, photoUrls, view)}
          className="mpPreviewFrame"
        />
      ) : (
        <p className="mpPreviewCollapsed">Vista previa oculta en esta sesión.</p>
      )}
    </aside>
  );

  const ramoExtra = (b: PageBouquet117): string => {
    const row = rows.find((r) => r.id === b.id);
    if (!row) return '';
    const anyVisibleUnreviewed = src.bouquets.some((x) => x.page.visible && x.costUnreviewed);
    const review = priceNeedsReview117(row) ? ' · Revisar precio' : '';
    if (b.page.price) {
      const cents = Object.values(b.page.price.sizes);
      const published = publishesPrice117(
        priceMode,
        { visible: b.page.visible, costUnreviewed: b.costUnreviewed, price: b.page.price },
        anyVisibleUnreviewed,
      );
      return `Desde ${formatMoney(Math.min(...cents))}${review}${published ? '' : ' · Oculto'}`;
    }
    if (b.page.visible) return b.costUnreviewed ? 'Precio en pausa' : 'Sin precio';
    return 'Sin precio';
  };

  const toggleModelVisible = async (b: PageBouquet117): Promise<void> => {
    const nextVisible = !b.page.visible;
    const ok = await commit({ kind: 'model', id: b.id, page: { visible: nextVisible } });
    if (ok) setToast({ text: nextVisible ? 'Visible en la vista previa' : 'Oculto · Puedes volver a mostrarlo' });
  };

  const toggleReview = async (review: PageReview117): Promise<void> => {
    await commit({ kind: 'review', action: 'visibility', id: review.id, visible: !review.visible });
  };

  const togglePost = async (post: PagePost117): Promise<void> => {
    await commit({ kind: 'post', action: 'visibility', id: post.id, visible: !post.visible });
  };

  const chooseFeatured = async (b: PageBouquet117): Promise<void> => {
    const ok = await commit({ kind: 'setting', patch: { featuredModelId: b.id } });
    if (ok) setToast({ text: `${b.name} abre la vitrina` });
  };

  const saveGlb = async (b: PageBouquet117): Promise<void> => {
    const slug = glbSlug.trim();
    const path = glbPathOf117(slug);
    if (path === null) {
      setGlbMessage(MY_PAGE_COPY_117.slugError);
      return;
    }
    setGlbMessage(null);
    const ok = await commit({ kind: 'model', id: b.id, page: { slug, glb: path } });
    if (ok) {
      setGlbModelId(null);
      setGlbSlug('');
    }
  };

  const addModelPhoto = async (b: PageBouquet117): Promise<void> => {
    const key = await pickPhotoKey();
    if (!key) return;
    const prepared = preparedPhotos([key]);
    const ok = await commit({
      kind: 'model',
      id: b.id,
      fields: { photoKey: key },
      ...(prepared ? { photos: prepared } : {}),
    });
    if (ok) setToast({ text: 'Foto guardada.' });
  };

  const changeDraftPhoto = async (): Promise<void> => {
    const key = await pickPhotoKey();
    if (!key || !draft) return;
    if (draft.kind === 'ramos' || draft.kind === 'redes') {
      setDraft({ ...draft, photoKey: key });
    } else if (draft.kind === 'resenas' || draft.kind === 'fotos') {
      setDraft({ ...draft, key });
    }
  };

  const removeDraftPhoto = (): void => {
    if (!draft) return;
    if (draft.kind === 'ramos' || draft.kind === 'redes') setDraft({ ...draft, photoKey: null });
    else if (draft.kind === 'resenas' || draft.kind === 'fotos') setDraft({ ...draft, key: '' });
  };

  const saveDraftRamo = async (): Promise<void> => {
    if (!draft || draft.kind !== 'ramos' || busyRef.current || !canEdit) return;
    const name = draft.name.trim();
    if (!name) {
      failDraft('Escribe el nombre público del ramo.');
      return;
    }
    if (name.length > 120) {
      failDraft('El nombre puede tener hasta 120 caracteres.');
      return;
    }
    const description = draft.description.trim();
    if (description.length > 500) {
      failDraft('La descripción puede tener hasta 500 caracteres.');
      return;
    }
    const baseB = src.bouquets.find((b) => b.id === draft.id);
    if (!baseB) {
      failDraft('Este ramo ya no está disponible.');
      return;
    }
    const fields: { name: string; description: string | null; photoKey?: string | null } = {
      name,
      description: description === '' ? null : description,
    };
    if (draft.photoKey !== baseB.photoKey) fields.photoKey = draft.photoKey;
    const prepared = draft.photoKey && draft.photoKey !== baseB.photoKey ? preparedPhotos([draft.photoKey]) : undefined;
    const change: PageChange117 = {
      kind: 'model',
      id: draft.id,
      ...(draft.visibilityDecided ? { page: { visible: draft.visible } } : {}),
      fields,
      ...(prepared ? { photos: prepared } : {}),
    };
    const ok = await commit(change);
    if (ok) {
      setDraft(null);
      setToast({ text: draft.visible ? 'Visible en la vista previa' : 'Oculto · Puedes volver a mostrarlo' });
    }
  };

  const saveDraftFoto = async (): Promise<void> => {
    if (!draft || draft.kind !== 'fotos') return;
    const key = draft.key && draft.key.trim() ? draft.key : null;
    const prepared = key ? preparedPhotos([key]) : undefined;
    const ok = await commit({
      kind: 'nosotras',
      slot: draft.slot,
      key,
      ...(prepared ? { photos: prepared } : {}),
    });
    if (ok) {
      setDraft(null);
      setToast({ text: 'Foto guardada.' });
    }
  };

  const saveDraftReview = async (): Promise<void> => {
    if (!draft || draft.kind !== 'resenas') return;
    const quote = draft.quote.trim();
    const tag = draft.tag.trim();
    const background = draft.background.trim();
    if (quote.length > 260) {
      failDraft('La cita puede tener hasta 260 caracteres.');
      return;
    }
    if (tag.length > 40) {
      failDraft('El motivo puede tener hasta 40 caracteres.');
      return;
    }
    if (background !== '' && !/^#[0-9A-Fa-f]{6}$/.test(background)) {
      failDraft('Escribe el fondo como #RRGGBB.');
      return;
    }
    if (draft.source !== '' && draft.source !== 'whatsapp' && draft.source !== 'instagram' && draft.source !== 'facebook') {
      failDraft('Elige WhatsApp, Instagram o Facebook.');
      return;
    }
    let alt = draft.alt.trim();
    if (!alt) alt = (tag || quote).slice(0, 120);
    if (!alt) {
      failDraft('Describe la imagen de la reseña.');
      return;
    }
    if (alt.length > 120) {
      failDraft('La descripción puede tener hasta 120 caracteres.');
      return;
    }
    if (!isPageImageKey117(draft.key)) {
      failDraft('Elige una imagen antes de guardar.');
      return;
    }
    if (draft.featured && !draft.visible) {
      failDraft('Solo una reseña visible puede destacarse.');
      return;
    }
    const review: PageReview117 = { id: draft.id, key: draft.key, alt, visible: draft.visible };
    const meta = cleanReviewMeta117({ ...draft, alt });
    const prepared = preparedPhotos([draft.key]);
    const ok = await commit({
      kind: 'review',
      action: draft.isNew ? 'add' : 'update',
      review,
      meta,
      featured: draft.featured,
      ...(prepared ? { photos: prepared } : {}),
    });
    if (ok) {
      setDraft(null);
      setToast({ text: draft.visible ? 'Visible en la vista previa' : 'Oculto · Puedes volver a mostrarlo' });
    }
  };

  const removeDraftReview = async (): Promise<void> => {
    if (!draft || draft.kind !== 'resenas' || draft.isNew) return;
    const previous = (src.page.reviews ?? []).find((review) => review.id === draft.id);
    if (!previous) return;
    const previousMeta = reviewMeta118For(previous, src.meta);
    const previousFeatured = resolveFeaturedReview118(src.page.reviews ?? [], src.meta) === previous.id;
    const ok = await commit({ kind: 'review', action: 'remove', id: previous.id });
    if (!ok) return;
    setDraft(null);
    setToast({
      text: 'Reseña borrada.',
      undo: () => {
        void (async () => {
          const restored = await commit({
            kind: 'review',
            action: 'add',
            review: previous,
            ...(previousMeta ? { meta: { ...previousMeta } } : {}),
            featured: previousFeatured,
          });
          if (restored) setToast(null);
        })();
      },
    });
  };

  const saveDraftPost = async (): Promise<void> => {
    if (!draft || draft.kind !== 'redes') return;
    const title = draft.title.trim();
    if (!title) {
      failDraft('Escribe un título.');
      return;
    }
    if (title.length > 80) {
      failDraft('El título puede tener hasta 80 caracteres.');
      return;
    }
    const text = draft.text.trim();
    if (text.length > 400) {
      failDraft('El texto puede tener hasta 400 caracteres.');
      return;
    }
    if (draft.postKind === 'red' && !text) {
      failDraft('Escribe el texto de la publicación.');
      return;
    }
    // m8 de #565: se guarda la forma canónica (sin hash ni parámetros ajenos); solo publicaciones de Instagram o Facebook.
    const url = draft.postKind === 'red' ? normalizeSocialUrl117(draft.url.trim()) ?? '' : '';
    if (draft.postKind === 'red' && !isSocialUrl117(url)) {
      failDraft('Pega el enlace de la publicación de Instagram o Facebook que empieza con https://.');
      return;
    }
    const post: PagePost117 = {
      id: draft.id,
      kind: draft.postKind,
      title,
      ...(text ? { text } : {}),
      date: draft.date,
      ...(draft.photoKey && isPageImageKey117(draft.photoKey) ? { photoKey: draft.photoKey } : {}),
      ...(draft.postKind === 'red' ? { url } : {}),
      visible: draft.visible,
    };
    const prepared = draft.photoKey ? preparedPhotos([draft.photoKey]) : undefined;
    const ok = await commit({
      kind: 'post',
      action: draft.isNew ? 'add' : 'update',
      post,
      ...(prepared ? { photos: prepared } : {}),
    });
    if (ok) {
      setDraft(null);
      setToast({ text: draft.visible ? 'Visible en la vista previa' : 'Oculto · Puedes volver a mostrarlo' });
    }
  };

  const removeDraftPost = async (): Promise<void> => {
    if (!draft || draft.kind !== 'redes' || draft.isNew) return;
    const previous = src.posts.find((post) => post.id === draft.id);
    if (!previous) return;
    const ok = await commit({ kind: 'post', action: 'remove', id: previous.id });
    if (!ok) return;
    setDraft(null);
    setToast({
      text: 'Publicación quitada.',
      undo: () => {
        void (async () => {
          const restored = await commit({ kind: 'post', action: 'add', post: previous });
          if (restored) setToast(null);
        })();
      },
    });
  };

  const fieldsBlock = (draftNode: Draft117) => (
    <div className="mpLayout">
      <div className="stack">
        {draftNode.kind === 'ramos' ? (
          <>
            <label>
              <span>Nombre público</span>
              <input
                type="text"
                data-testid="mypage-ramo-name"
                maxLength={120}
                value={draftNode.name}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'ramos' ? { ...current, name: value } : current));
                }}
              />
            </label>
            <label>
              <span>Descripción pública</span>
              <textarea
                rows={5}
                data-testid="mypage-ramo-description"
                maxLength={500}
                value={draftNode.description}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'ramos' ? { ...current, description: value } : current));
                }}
              />
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                data-testid="mypage-ramo-visible"
                checked={draftNode.visible}
                disabled={ro}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setDraft((current) => (current && current.kind === 'ramos' ? { ...current, visible: checked, visibilityDecided: true } : current));
                }}
              />
              <span>Mostrar en mi página</span>
            </label>
            <small id="mpPrice">
              {(() => {
                const row = priceRows117(src).find((r) => r.id === draftNode.id);
                if (!row) return '';
                if (row.price) {
                  const sizes = Object.values(row.price.sizes);
                  return `Desde ${formatMoney(Math.min(...sizes))} MXN${priceNeedsReview117(row) ? ' · Revisar precio' : ''}`;
                }
                return row.currentSizes && Object.keys(row.currentSizes).length > 0
                  ? `Desde ${formatMoney(Math.min(...Object.values(row.currentSizes)))} MXN · Oculto`
                  : 'Sin precio';
              })()}
            </small>
            <h2>Foto</h2>
            <div className="mpPhoto">
              {thumb(
                draftNode.photoKey,
                draftNode.name || 'Ramo',
                'mpSquare',
              )}
              <div>
                <button type="button" className="link" disabled={ro} onClick={() => { void changeDraftPhoto(); }}>
                  {draftNode.photoKey ? 'Cambiar foto' : 'Elegir imagen'}
                </button>
                {draftNode.photoKey ? (
                  <button type="button" className="link" disabled={ro} onClick={removeDraftPhoto}>
                    Quitar foto
                  </button>
                ) : null}
              </div>
            </div>
            <small className="mpFieldHelp">Las fotos privadas no se publican. Elige una foto pública o deja la flor de MACA.</small>
          </>
        ) : null}

        {draftNode.kind === 'fotos' ? (
          <>
            <p>{SLOT_LABEL117[draftNode.slot]}</p>
            <div className="mpPhoto">
              {thumb(draftNode.key, SLOT_LABEL117[draftNode.slot], 'mpSquare')}
              <div>
                <button type="button" className="link" disabled={ro} onClick={() => { void changeDraftPhoto(); }}>
                  {draftNode.key ? 'Cambiar foto' : 'Elegir imagen'}
                </button>
                {draftNode.key ? (
                  <button type="button" className="link" disabled={ro} onClick={removeDraftPhoto}>
                    Quitar foto
                  </button>
                ) : null}
              </div>
            </div>
            <small className="mpFieldHelp">Sin una foto renovada, la landing conserva la foto del paquete de esa ranura.</small>
          </>
        ) : null}

        {draftNode.kind === 'resenas' ? (
          <>
            <label>
              <span>Red de la reseña</span>
              <select
                data-testid="mypage-review-source"
                value={draftNode.source}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value as PageReviewSource118 | '';
                  setDraft((current) => (current && current.kind === 'resenas' ? { ...current, source: value } : current));
                }}
              >
                <option value="">Sin red</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
              </select>
            </label>
            <label>
              <span>Cita de la reseña (opcional)</span>
              <textarea
                rows={3}
                data-testid="mypage-review-quote"
                maxLength={260}
                value={draftNode.quote}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'resenas' ? { ...current, quote: value } : current));
                }}
              />
            </label>
            <label>
              <span>Motivo o pedido (opcional)</span>
              <input
                type="text"
                data-testid="mypage-review-tag"
                maxLength={40}
                value={draftNode.tag}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'resenas' ? { ...current, tag: value } : current));
                }}
              />
            </label>
            <label>
              <span>Fondo de la polaroid (opcional, #RRGGBB)</span>
              <input
                type="text"
                data-testid="mypage-review-background"
                maxLength={7}
                placeholder="#f5e6d8"
                value={draftNode.background}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'resenas' ? { ...current, background: value } : current));
                }}
              />
            </label>
            <small className="mpFieldHelp">La cita, red, motivo y fondo viven aparte de la lista canónica; nunca se publican si ocultas o quitas la reseña.</small>
            <label>
              <span>Describe la reseña para quien no la ve</span>
              <textarea
                rows={5}
                data-testid="mypage-review-alt"
                maxLength={120}
                value={draftNode.alt}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'resenas' ? { ...current, alt: value } : current));
                }}
              />
            </label>
            <small className="mpFieldHelp">Elige capturas con permiso y sin nombres, teléfonos ni datos del pedido. No pegues recortes privados.</small>
            <div className="mpPhoto">
              {thumb(draftNode.key ? draftNode.key : null, draftNode.alt || 'Imagen de reseña', 'mpSquare')}
              <div>
                <button type="button" className="link" disabled={ro} onClick={() => { void changeDraftPhoto(); }}>
                  {draftNode.key ? 'Cambiar foto' : 'Elegir imagen'}
                </button>
                {draftNode.key ? (
                  <button type="button" className="link" disabled={ro} onClick={removeDraftPhoto}>
                    Quitar foto
                  </button>
                ) : null}
              </div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                data-testid="mypage-review-visible"
                checked={draftNode.visible}
                disabled={ro}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setDraft((current) => (current && current.kind === 'resenas'
                    ? { ...current, visible: checked, ...(checked ? {} : { featured: false }) }
                    : current));
                }}
              />
              <span>Mostrar en mi página</span>
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                data-testid="mypage-review-featured"
                checked={draftNode.featured}
                disabled={ro || !draftNode.visible}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setDraft((current) => (current && current.kind === 'resenas' ? { ...current, featured: checked } : current));
                }}
              />
              <span>Destacar como reseña principal</span>
            </label>
          </>
        ) : null}

        {draftNode.kind === 'redes' ? (
          <>
            {draftNode.postKind === 'red' ? (
              <label>
                <span>Enlace de la publicación</span>
                <input
                  type="text"
                  data-testid="mypage-post-url"
                  maxLength={300}
                  value={draftNode.url}
                  disabled={ro}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDraft((current) => (current && current.kind === 'redes' ? { ...current, url: value } : current));
                  }}
                />
              </label>
            ) : null}
            <label>
              <span>Título</span>
              <input
                type="text"
                data-testid="mypage-post-title"
                maxLength={80}
                value={draftNode.title}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'redes' ? { ...current, title: value } : current));
                }}
              />
            </label>
            <label>
              <span>{draftNode.postKind === 'blog' ? 'Texto de tu entrada' : 'Texto para tu página'}</span>
              <textarea
                rows={5}
                data-testid="mypage-post-text"
                maxLength={400}
                value={draftNode.text}
                disabled={ro}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => (current && current.kind === 'redes' ? { ...current, text: value } : current));
                }}
              />
            </label>
            {draftNode.postKind === 'blog' ? (
              <>
                <h2>Foto</h2>
                <div className="mpPhoto">
                  {thumb(draftNode.photoKey, draftNode.title || 'Publicación', 'mpSquare')}
                  <div>
                    <button type="button" className="link" disabled={ro} onClick={() => { void changeDraftPhoto(); }}>
                      {draftNode.photoKey ? 'Cambiar foto' : 'Agregar foto'}
                    </button>
                    {draftNode.photoKey ? (
                      <button type="button" className="link" disabled={ro} onClick={removeDraftPhoto}>
                        Quitar foto
                      </button>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}
            <label className="toggle">
              <input
                type="checkbox"
                data-testid="mypage-post-visible"
                checked={draftNode.visible}
                disabled={ro}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setDraft((current) => (current && current.kind === 'redes' ? { ...current, visible: checked } : current));
                }}
              />
              <span>Mostrar en mi página</span>
            </label>
          </>
        ) : null}

        <div ref={draftErrorRef} tabIndex={-1} role="alert" className="mpDraftError" data-testid="mypage-draft-error">{draftError ?? ''}</div>
        <div className="mpActions">
          <button
            type="button"
            className="btn"
            data-testid="mypage-save"
            disabled={ro}
            onClick={() => {
              if (!draft) return;
              if (draft.kind === 'ramos') void saveDraftRamo();
              else if (draft.kind === 'fotos') void saveDraftFoto();
              else if (draft.kind === 'resenas') void saveDraftReview();
              else void saveDraftPost();
            }}
          >
            Guardar cambios
          </button>
          <button type="button" className="link" onClick={openPreview}>Vista previa</button>
          {draftNode.kind === 'resenas' && draftNode.isNew ? null : draftNode.kind === 'resenas' ? (
            <button
              type="button"
              className="link"
              data-testid="mypage-review-remove"
              disabled={ro}
              onClick={() => { void removeDraftReview(); }}
            >
              Borrar reseña
            </button>
          ) : null}
          {draftNode.kind === 'redes' && !draftNode.isNew ? (
            <button
              type="button"
              className="link"
              data-testid="mypage-post-remove"
              disabled={ro}
              onClick={() => { void removeDraftPost(); }}
            >
              Quitar publicación
            </button>
          ) : null}
        </div>
        <small className="mpFieldHelp">Los cambios se ven en tu página en unos minutos.</small>
      </div>
      {previewFrame()}
    </div>
  );

  const editor = draft ? (
    <>
      <header className="head">
        <button type="button" className="link back" onClick={goBack}>Volver</button>
        <h1>
          {draft.kind === 'ramos'
            ? src.bouquets.find((b) => b.id === draft.id)?.name ?? 'Ramo'
            : draft.kind === 'fotos'
              ? SLOT_LABEL117[draft.slot]
              : draft.kind === 'resenas'
                ? 'Imagen de reseña'
                : draft.postKind === 'blog'
                  ? 'Blog del taller'
                  : 'Publicación de redes'}
        </h1>
      </header>
      {fieldsBlock(draft)}
    </>
  ) : null;

  const home = (
    <>
      <header className="head">
        <button type="button" className="link back" onClick={goBack}>Volver</button>
        <h1>Mi página</h1>
      </header>
      <div className="mpLayout">
      <div className="stack">
        <div className="mpActions">
          <button type="button" className="btn mini" data-testid="mypage-preview" onClick={openPreview}>Vista previa</button>
        </div>
        <p className="mpNote">Los cambios se ven en tu página en unos minutos.</p>
        {pricePanel}
        <div className="mpList">
          <button type="button" className="item" data-testid="mypage-open-ramos" onClick={() => openSection('ramos')}>
            {thumb(src.bouquets.find((b) => b.id !== showcaseLead?.id)?.photoKey ?? showcaseLead?.photoKey, 'Ramos y precios')}
            <span className="grow">
              <b>Ramos y precios</b>
              <small>{visibleCountLabel117(ramoCount.shown, ramoCount.total)}</small>
            </span>
          </button>
          <button type="button" className="item" data-testid="mypage-open-vitrina" onClick={() => openSection('vitrina')}>
            {thumb(showcaseLead?.photoKey, 'Vitrina 3D')}
            <span className="grow">
              <b>Vitrina 3D</b>
              <small>{showcaseRowLabel117(showcaseLead?.name ?? null)}</small>
            </span>
          </button>
          <button type="button" className="item" data-testid="mypage-open-fotos" onClick={() => openSection('fotos')}>
            {thumb(src.page.nosotras?.['las-dos'], 'Fotos de Nosotras')}
            <span className="grow">
              <b>Fotos de Nosotras</b>
              <small>{nosotrasRowLabel117()}</small>
            </span>
          </button>
          <button type="button" className="item" data-testid="mypage-open-resenas" onClick={() => openSection('resenas')}>
            {thumb(reviews.find((review) => review.visible)?.key, 'Reseñas')}
            <span className="grow">
              <b>Reseñas</b>
              <small>{visibleCountLabel117(reviewCount.shown, reviewCount.total)}{src.meta?.featuredReviewId ? ' · destacada' : ''}</small>
            </span>
          </button>
          <button type="button" className="item" data-testid="mypage-open-redes" onClick={() => openSection('redes')}>
            {thumb(src.posts.find((post) => post.photoKey)?.photoKey, 'Blog y redes')}
            <span className="grow">
              <b>Blog y redes</b>
              <small>{visibleCountLabel117(postCount.shown, postCount.total)}</small>
            </span>
          </button>
        </div>
        <details className="mpHelp">
          <summary>¿Qué puedo cambiar?</summary>
          <p>Elige qué se ve y qué guardas para después. Ocultar conserva el contenido. El orden, los títulos de cada sección, las políticas, los contactos y el diseño se mantienen.</p>
        </details>
      </div>
      {previewFrame()}
      </div>
    </>
  );

  const ramosView = (
    <>
      <header className="head">
        <button type="button" className="link back" onClick={goBack}>Volver</button>
        <h1>Ramos y precios</h1>
        <button type="button" className="link" onClick={openPreview}>Vista previa</button>
      </header>
      <div className="mpLayout">
      <div className="stack">
        {pricePanel}
        <p className="mpNote">
          Costos revisados: {src.bouquets.filter((b) => !b.costUnreviewed).length} de {src.bouquets.length}.
        </p>
        <div>
          {src.bouquets.length === 0 ? <p>Aún no hay publicaciones aquí.</p> : null}
          {src.bouquets.map((b) => (
            <div className="mpRow" key={b.id} data-testid={`mypage-ramo-${b.id}`}>
              <button type="button" className="item" data-testid={`mypage-ramo-edit-${b.id}`} onClick={() => { setDraftError(null); setDraft(ramoDraft117(b)); }}>
                {thumb(b.photoKey, b.name)}
                <span className="grow">
                  <b>{b.name}</b>
                  <small>{ramoExtra(b)}</small>
                  <span className="tag-row">
                    <span className={b.page.visible ? 'mpStatusTag' : 'mpOffTag'}>{b.page.visible ? 'Visible' : 'Oculto'}</span>
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="link"
                data-testid={`mypage-ramo-toggle-${b.id}`}
                disabled={ro}
                aria-label={`${b.page.visible ? 'Ocultar' : 'Mostrar'} ramo ${b.name}`}
                onClick={() => { void toggleModelVisible(b); }}
              >
                {b.page.visible ? 'Ocultar ramo' : 'Mostrar ramo'}
              </button>
            </div>
          ))}
        </div>
      </div>
      {previewFrame()}
      </div>
    </>
  );

  const vitrinaView = (
    <>
      <header className="head">
        <button type="button" className="link back" onClick={goBack}>Volver</button>
        <h1>Vitrina 3D</h1>
        <button type="button" className="link" onClick={openPreview}>Vista previa</button>
      </header>
      <div className="mpLayout">
      <div className="stack">
        {showcaseLead ? (
          <div className="mpFeature">
            {thumb(showcaseLead.photoKey, showcaseLead.name, 'mpHero')}
            <div>
              <small>Abre la vitrina</small>
              <h2>{showcaseLead.name}</h2>
              <p>{showcaseLead.page.glb ? MY_PAGE_COPY_117.modelLocal : 'Se verá la foto hasta que esté lista la vista 3D.'}</p>
            </div>
          </div>
        ) : (
          <p>Todavía no tienes ramos visibles.</p>
        )}
        <p className="mpNote">{MY_PAGE_COPY_117.showcaseNote}</p>
        <div className="mpActions">
          <button type="button" className="link" onClick={() => openSection('ramos')}>Elegir ramos visibles</button>
        </div>
        {glbMessage ? <div className="warn" role="alert">{glbMessage}</div> : null}
        <div>
          {visibleBouquets.map((b) => {
            const lead = showcaseLead?.id === b.id || src.page.featuredModelId === b.id;
            return (
              <div className="mpEntry" key={b.id} data-testid={`mypage-vitrina-${b.id}`}>
                <div className="row">
                  {thumb(b.photoKey, b.name)}
                  <div className="grow">
                    <b>{b.name}</b>
                    <small>{b.page.glb ? MY_PAGE_COPY_117.modelLocal : 'Solo foto'}</small>
                  </div>
                </div>
                <div className="mpActions">
                  {lead ? (
                    <span className="tag gold">Protagonista</span>
                  ) : (
                    <button type="button" className="link" disabled={ro} onClick={() => { void chooseFeatured(b); }}>
                      Elegir protagonista
                    </button>
                  )}
                  {b.page.glb ? (
                    <button type="button" className="link" onClick={openPreview}>Girar el ramo</button>
                  ) : (
                    <button
                      type="button"
                      className="link"
                      disabled={ro}
                      onClick={() => {
                        setGlbModelId(glbModelId === b.id ? null : b.id);
                        setGlbSlug(b.page.slug ?? '');
                        setGlbMessage(null);
                      }}
                    >
                      {MY_PAGE_COPY_117.uploadModel}
                    </button>
                  )}
                  {!b.page.glb && b.photoKey === null ? (
                    <button type="button" className="link" disabled={ro} onClick={() => { void addModelPhoto(b); }}>
                      Agregar foto
                    </button>
                  ) : !b.page.glb ? (
                    <button type="button" className="link" onClick={openPreview}>Probar 3D</button>
                  ) : null}
                </div>
                {glbModelId === b.id ? (
                  <div className="mpEditorFields" style={{ flexBasis: '100%' }}>
                    <label>
                      <span>{MY_PAGE_COPY_117.slugLabel}</span>
                      <input
                        type="text"
                        data-testid="mypage-glb-slug"
                        value={glbSlug}
                        disabled={ro}
                        onChange={(event) => setGlbSlug(event.target.value)}
                      />
                    </label>
                    <div className="mpActions">
                      <button type="button" className="btn light" disabled={ro} onClick={() => { void saveGlb(b); }}>
                        {MY_PAGE_COPY_117.saveModel}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      {previewFrame()}
      </div>
    </>
  );

  const fotosView = (
    <>
      <header className="head">
        <button type="button" className="link back" onClick={goBack}>Volver</button>
        <h1>Fotos de Nosotras</h1>
        <button type="button" className="link" onClick={openPreview}>Vista previa</button>
      </header>
      <div className="mpLayout">
      <div className="stack">
        <p>Renueva cada foto en su lugar. La foto de las dos también aparece en la portada de Ramos.</p>
        <div>
          {NOSOTRAS_SLOTS_117.map((slot) => {
            const key = src.page.nosotras?.[slot] ?? null;
            return (
              <div className="mpRow" key={slot} data-testid={`mypage-foto-${slot}`}>
                <button
                  type="button"
                  className="item"
                  onClick={() => { setDraftError(null); setDraft({ kind: 'fotos', slot, key }); }}
                >
                  {thumb(key, SLOT_LABEL117[slot])}
                  <span className="grow">
                    <b>{SLOT_LABEL117[slot]}</b>
                    <small>{key ? 'Foto renovada' : 'Foto del paquete de la landing'}</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="link"
                  disabled={ro}
                  onClick={() => { setDraftError(null); setDraft({ kind: 'fotos', slot, key }); }}
                >
                  Cambiar foto
                </button>
              </div>
            );
          })}
        </div>
      </div>
      {previewFrame()}
      </div>
    </>
  );

  const featuredReviewId = resolveFeaturedReview118(reviews, src.meta);
  const featuredReview = featuredReviewId === null
    ? null
    : reviews.find((review) => review.id === featuredReviewId && review.visible) ?? null;
  const visibleReviews = reviews.filter((review) => review.visible);
  const otherVisibleReviews = visibleReviews.filter((review) => review.id !== featuredReviewId);
  const hiddenReviews = reviews.filter((review) => !review.visible);
  const openReviewDraft = (review: PageReview117): void => {
    setDraftError(null);
    setDraft(reviewDraft117(
      review,
      false,
      reviewMeta118For(review, src.meta),
      featuredReviewId === review.id,
    ));
  };
  const reviewMetaLine = (review: PageReview117): string => {
    const meta = reviewMeta118For(review, src.meta);
    if (!meta) return 'Imagen de reseña';
    const parts: string[] = [];
    if (meta.source === 'whatsapp') parts.push('WhatsApp');
    else if (meta.source === 'instagram') parts.push('Instagram');
    else if (meta.source === 'facebook') parts.push('Facebook');
    if (meta.tag) parts.push(meta.tag);
    if (meta.quote) parts.push(`«${meta.quote.length > 54 ? `${meta.quote.slice(0, 54)}…` : meta.quote}»`);
    return parts.join(' · ') || 'Imagen de reseña';
  };
  const reviewRow = (review: PageReview117, featured: boolean) => {
    const meta = reviewMeta118For(review, src.meta);
    return (
      <div
        className={`mpRow mpReviewRow${featured ? ' isFeatured' : ''}`}
        key={review.id}
        data-testid={`mypage-review-${review.id}`}
        style={meta?.background ? { background: meta.background } : undefined}
      >
        <button type="button" className="item" onClick={() => openReviewDraft(review)}>
          {thumb(review.key, review.alt || 'Imagen de reseña')}
          <span className="grow">
            <b>{featured ? 'Reseña destacada' : (meta?.tag || review.alt || 'Imagen de reseña')}</b>
            <small>{reviewMetaLine(review)}</small>
            <span className={review.visible ? 'mpStatusTag' : 'mpOffTag'}>{review.visible ? 'Visible' : 'Guardada · no se ve'}</span>
          </span>
        </button>
        <div className="mpActions">
          {review.visible ? (
            <button
              type="button"
              className="link"
              data-testid={`mypage-review-feature-${review.id}`}
              aria-label={featured ? `Quitar destacada ${review.alt || 'Imagen de reseña'}` : `Destacar ${review.alt || 'Imagen de reseña'}`}
              aria-pressed={featured}
              disabled={ro}
              onClick={() => {
                void (async () => {
                  const ok = await commit({ kind: 'featured', id: featured ? null : review.id });
                  if (ok && !featured) setToast({ text: 'Reseña destacada en la vista previa' });
                })();
              }}
            >
              {featured ? 'Γÿà Destacada' : 'Γÿå Destacar'}
            </button>
          ) : null}
          <button
            type="button"
            className="link"
            disabled={ro}
            aria-label={`${review.visible ? 'Ocultar' : 'Volver a poner'} ${review.alt || 'Imagen de reseña'}`}
            onClick={() => { void toggleReview(review); }}
          >
            {review.visible ? 'Ocultar' : 'Volver a poner'}
          </button>
        </div>
      </div>
    );
  };

  const resenasView = (
    <>
      <header className="head">
        <button type="button" className="link back" onClick={goBack}>Volver</button>
        <h1>Reseñas</h1>
        <button type="button" className="link" onClick={openPreview}>Vista previa</button>
      </header>
      <div className="mpLayout">
      <div className="stack">
        <div className="mpActions">
          <button
            type="button"
            className="btn mini"
            data-testid="mypage-add-review"
            disabled={ro}
            onClick={() => {
              setDraftError(null);
              setDraft(reviewDraft117({ id: newId(), key: '', alt: '', visible: true }, true, undefined, false));
            }}
          >
            Agregar reseña
          </button>
        </div>
        <p className="mpNote">Elige capturas con permiso y sin nombres, teléfonos ni fotos de perfil. No uses recortes privados ajenos a tu taller.</p>
        <div>
          {visibleReviews.length === 0 ? <p>Aún no hay reseñas visibles.</p> : null}
          {featuredReview ? reviewRow(featuredReview, true) : null}
          {otherVisibleReviews.map((review) => reviewRow(review, false))}
        </div>
        {hiddenReviews.length > 0 ? (
          <section className="stack" aria-labelledby="mpHiddenReviews">
            <h2 id="mpHiddenReviews">Guardadas · no se ven</h2>
            <small className="mpFieldHelp">Siguen guardadas con sus metadatos, pero nunca salen en la página pública ni en la vista previa.</small>
            {hiddenReviews.map((review) => reviewRow(review, false))}
          </section>
        ) : null}
      </div>
      {previewFrame()}
      </div>
    </>
  );
  const redesView = (
    <>
      <header className="head">
        <button type="button" className="link back" onClick={goBack}>Volver</button>
        <h1>Blog y redes</h1>
        <button type="button" className="link" onClick={openPreview}>Vista previa</button>
      </header>
      <div className="mpLayout">
      <div className="stack">
        <div className="mpActions">
          <button
            type="button"
            className="btn mini"
            data-testid="mypage-add-blog"
            disabled={ro}
            onClick={() => {
              setDraftError(null);
              setDraft(postDraft117({ id: newId(), kind: 'blog', title: '', text: '', date: today, visible: true }, true));
            }}
          >
            Escribir en el blog
          </button>
          <button
            type="button"
            className="link"
            data-testid="mypage-add-red"
            disabled={ro}
            onClick={() => {
              setDraftError(null);
              setDraft(postDraft117({ id: newId(), kind: 'red', title: '', text: '', date: today, url: '', visible: true }, true));
            }}
          >
            Agregar de redes
          </button>
        </div>
        <p className="mpNote">En «Redes» se pueden ver juntas las publicaciones o filtrar por Blog del taller y redes sociales.</p>
        <div className="chips" role="group" aria-label="Publicaciones">
          {(['Todo', 'Blog del taller', 'Redes'] as const).map((label, index) => (
            <button
              key={label}
              type="button"
              className={`chip${group === index ? ' on' : ''}`}
              aria-pressed={group === index}
              onClick={() => setGroup(index as 0 | 1 | 2)}
            >
              {label}
            </button>
          ))}
        </div>
        <div>
          {filteredPosts.length === 0 ? <p>Aún no hay publicaciones aquí.</p> : null}
          {filteredPosts.map((post) => (
            <div className="mpRow" key={post.id} data-testid={`mypage-post-${post.id}`}>
              <button
                type="button"
                className="item"
                onClick={() => { setDraftError(null); setDraft(postDraft117(post, false)); }}
              >
                {thumb(post.photoKey, post.title || postSource117(post))}
                <span className="grow">
                  <b>{post.title || 'Sin nombre'}</b>
                  <small>{postSource117(post)} · {formatDay117(post.date)}</small>
                  <span className={post.visible ? 'mpStatusTag' : 'mpOffTag'}>{post.visible ? 'Visible' : 'Oculto'}</span>
                </span>
              </button>
              <button
                type="button"
                className="link"
                disabled={ro}
                aria-label={`${post.visible ? 'Ocultar' : 'Mostrar'} ${post.title || 'Sin nombre'}`}
                onClick={() => { void togglePost(post); }}
              >
                {post.visible ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          ))}
        </div>
      </div>
      {previewFrame()}
      </div>
    </>
  );

  let body: ReactElement;
  if (draft && editor) body = editor;
  else if (view === 'ramos') body = ramosView;
  else if (view === 'vitrina') body = vitrinaView;
  else if (view === 'fotos') body = fotosView;
  else if (view === 'resenas') body = resenasView;
  else if (view === 'redes') body = redesView;
  else body = home;

  return (
    <div className="buy117 mpOwner" data-testid="mypage-page" data-workshop-screen="MyPage117" aria-busy={busy || loading}>
      <style>{purchaseStyle117 + myPageStyle117}</style>
      <div className="wrap">
        {shownError ? (
          <div className="warn" role="alert" data-testid="mypage-error">
            <span>{shownError}</span>{' '}
            <button type="button" className="link" disabled={busy || loading} onClick={() => { void loadScreen(); }}>
              Recargar
            </button>
          </div>
        ) : null}
        {conflict ? (
          <div className="warn" role="alert" data-testid="mypage-conflict">
            <span>En el otro teléfono cambió {conflict.question.label}.</span>
            <span>Aquí: {conflict.question.mine} · Allá: {conflict.question.theirs}</span>
            <div className="mpActions">
              <button type="button" className="link" disabled={ro} onClick={() => { void keepTheirs(); }}>
                Conservar la otra
              </button>
              <button type="button" className="link" disabled={ro} onClick={() => { void keepMine(); }}>
                Usar la mía
              </button>
            </div>
          </div>
        ) : null}
        {busy && source && loading ? <small role="status">Cargando…</small> : null}
        {body}
      </div>
      {toast ? (
        <div className="mpToasty" role="status" aria-live="polite" aria-atomic="true">
          <span>{toast.text}</span>
          {toast.undo ? (
            <button
              type="button"
              className="link"
              data-testid="mypage-undo"
              disabled={ro}
              onClick={() => {
                const current = toastRef.current;
                setToast(null);
                current?.undo?.();
              }}
            >
              Deshacer
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
