import type {
  AuthorizedPrice117,
  ModelPage117,
  NosotrasSlot117,
  PagePost117,
  PagePostKind117,
  PagePriceMode117,
  PageReview117,
  PriceDecision117,
  SettingPage117,
} from '../../../shared/src/domain/page117';
import type { PageMeta118, PageReviewMeta118 } from '../../../shared/src/domain/sidecars118';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';

/** One active bouquet outside the Papelera, with the page fields and today's price per size (#565). */
export type PageBouquet117 = {
  id: string;
  name: string;
  description: string;
  photoKey: string | null;
  page: ModelPage117;
  sizes: { id: string; label: string }[];
  /** Today's price in cents per size id (`base` and each variant), computed from the catalog. */
  currentSizes: Record<string, number>;
  /** True when one of its materials has no reviewed cost (`costUnreviewed117`). */
  costUnreviewed: boolean;
  changedAt?: string | null;
  revision: number;
};

/** What Mi página reads: the setting page/posts and the publishable bouquets, each bound to its revision. */
export type PageSource117 = {
  settingRevision: number;
  page: SettingPage117;
  posts: PagePost117[];
  bouquets: PageBouquet117[];
  /** Lateral v1.18 review metadata; absent means empty and never invalidates canonical page117. */
  meta?: PageMeta118;
  /** Revision of pageMeta118/global, or null when the sidecar does not exist yet. */
  metaRevision?: number | null;
};

export type PageModelPatch117 = {
  visible?: boolean;
  slug?: string | null;
  glb?: string | null;
  price?: AuthorizedPrice117 | null;
};

export type PageModelFields117 = {
  name?: string;
  description?: string | null;
  photoKey?: string | null;
};

/** The operations Mi página can ask to save. Only list operations are rebased on a stale revision. */
export type PageChange117 =
  | { kind: 'setting'; patch: { prices?: PagePriceMode117; featuredModelId?: string | null } }
  | {
      kind: 'prices';
      mode: PagePriceMode117;
      decision?: PriceDecision117;
      prices: Record<string, AuthorizedPrice117 | null>;
      photos?: ReadonlyMap<string, string>;
    }
  | {
      kind: 'review';
      action: 'add' | 'update' | 'remove' | 'visibility';
      review?: PageReview117;
      id?: string;
      visible?: boolean;
      photos?: ReadonlyMap<string, string>;
      /** Optional lateral v1.18 metadata tied to this canonical review id+key. */
      meta?: PageReviewMeta118;
      /** True stars this review (only while visible); false clears the star when this review held it. */
      featured?: boolean;
    }
  | { kind: 'featured'; id: string | null }
  | { kind: 'review-costs' }
  | {
      kind: 'post';
      action: 'add' | 'update' | 'remove' | 'visibility';
      post?: PagePost117;
      id?: string;
      visible?: boolean;
      photos?: ReadonlyMap<string, string>;
    }
  | { kind: 'nosotras'; slot: NosotrasSlot117; key: string | null; photos?: ReadonlyMap<string, string> }
  | {
      kind: 'model';
      id: string;
      page?: PageModelPatch117;
      fields?: PageModelFields117;
      photos?: ReadonlyMap<string, string>;
    };

/** A scalar changed on both phones: the screen shows both values and the florist chooses. */
export type PageQuestion117 = {
  field: string;
  label: string;
  theirs: string;
  mine: string;
};

export class PageConflictError117 extends Error {
  constructor(readonly question: PageQuestion117) {
    super('La información cambió en el otro teléfono.');
    this.name = 'PageConflictError117';
  }
}

export const PAGE_STALE_117 = 'La información cambió. Vuelve a cargar antes de guardar.';

export class PageStaleError117 extends Error {
  constructor() {
    super(PAGE_STALE_117);
    this.name = 'PageStaleError117';
  }
}

/** A save the page itself refuses (missing name, long text, invalid photo, item gone): its message is for the florist. */
export class PageValidationError117 extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PageValidationError117';
  }
}

/**
 * Errors of a Mi página save that reach the screen while the write is live (M4 of #565): the conflict opens the
 * «Elegir» dialog, a stale revision and a validation show their own text. Anything else stays «No autorizado».
 */
export function pageSaveFailure117(error: unknown): boolean {
  return error instanceof PageConflictError117 || error instanceof PageStaleError117 || error instanceof PageValidationError117;
}

export type MyPageProps117 = {
  today?: string;
  now?: () => string;
  canEdit: boolean;
  load: () => Promise<PageSource117>;
  save: (base: PageSource117, change: PageChange117) => Promise<PageSource117>;
  back: () => void;
  preview?: () => void;
  editId?: string | null;
  newId?: () => string;
  photos?: PrivatePhotos117;
  /** #648/#651: opens Flores e insumos from the price notice without duplicating routes. */
  openMaterials?: () => void;
};

/** Copy from v1.17 that contains a vocabulary-test word lives in `myPageCopy117.ts`, outside the UI scan. */
export const PAGE_POST_KIND_LABEL117: Record<PagePostKind117, string> = {
  blog: 'Blog del taller',
  red: 'Publicación de redes',
};
