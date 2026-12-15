# Brownfield baseline

- `main` en 320b2777 (#401 sistema base, #402 lote 1).
- `src/ui/system/tokens.ts`: Plus Jakarta Sans 400–700, botón en sans 600 de 16, radios de campo y botón 14, `DISABLED_OPACITY` 0.38, píldoras con fondo tenue.
- `Button.tsx`: secundario con contorno de 1.5 px; apagado al 38 %. `Pills.tsx`: estado en píldora pizarra, dinero en ocre o salvia, «Sin anticipo» como píldora ocre. `SaveIndicator.tsx`: cápsula con punto para ocre y terracota.
- Crema plana sin sombras, salvo el botón flotante (`fabShadow`).
- 49 archivos de pantallas usan `theme.ts`; ninguna pantalla de `main` importa `src/ui/system/` fuera de la vitrina.
- Lote 4 abierto en otra sesión (#404, #406, #408): agrega `Surface` y amplía `ListRow` en `src/ui/system/`, y usa P-50 a P-52 y E-082 a E-084. Este change usa P-53 y E-085 y no toca esos archivos hasta que su rama esté en `main`.
