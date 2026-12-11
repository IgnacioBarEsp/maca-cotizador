## ADDED Requirements

### Requirement: Scripts propios y paquete sin archivos internos
La landing SHALL servir el visor 3D y su decodificador Draco desde su propio origen, con la versión exacta en la ruta. Su `script-src` SHALL NOT permitir `'unsafe-inline'` ni un CDN de scripts, y SHALL listar el hash de cada script en línea. El paquete publicado SHALL NOT llevar el README, las sondas de QA, los scripts de generación ni las carpetas de fuentes y capturas.

#### Scenario: Ramo en 3D con la CSP cerrada
- **WHEN** el visitante llega a la vitrina 3D en un celular
- **THEN** el ramo se ve con sus texturas, sin peticiones a un CDN de scripts y sin violaciones de CSP en la consola

#### Scenario: Paquete con un archivo interno
- **WHEN** se ejecuta `node landing/qa-paquete.mjs <paquete>` sobre un paquete con `README.md` o una sonda `qa-*.mjs`
- **THEN** la comprobación falla y nombra cada archivo

#### Scenario: Script en línea sin hash
- **WHEN** un script en línea de `index.html` cambia y `_headers` conserva el hash anterior
- **THEN** la comprobación falla e imprime el hash que falta
