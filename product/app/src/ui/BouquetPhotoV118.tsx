// Pieza visual compartida de la foto del ramo (P-134, flujo 20): foto instantánea con marco de papel y cinta kraft.
// Administrar ramos la consume en #649; Cotizar la consumirá al integrar #647 sin duplicar la forma.
import type { ReactNode } from 'react';

export const BOUQUET_PHOTO_CLASS_V118 = 'k18--photo-frame';

export function bouquetPhotoClassName118(extra?: string): string {
  return extra ? `${BOUQUET_PHOTO_CLASS_V118} ${extra}` : BOUQUET_PHOTO_CLASS_V118;
}

export function BouquetPhotoV118({
  src,
  alt,
  emptyLabel = 'Sin foto',
  className,
  children,
}: {
  src?: string | null;
  alt: string;
  emptyLabel?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={bouquetPhotoClassName118(className)}>
      {src ? <img className="photo" src={src} alt={alt} /> : <span className="photo-empty">{emptyLabel}</span>}
      {children}
    </div>
  );
}
