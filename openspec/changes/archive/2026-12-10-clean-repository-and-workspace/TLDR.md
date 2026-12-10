# TL;DR: repositorio y carpeta limpios

## Intención

Que el repositorio y la carpeta de proyectos queden sin trabajo suelto: nada sin commit ni sin subir, y sin worktrees ni ramas que sobren. Cada entrada de la raíz tiene dueño.

## Límite

Este change versiona tres cosas:

- la regla «Research library», rescatada del checkout principal, con sus espejos regenerados;
- tres patrones nuevos en `.gitignore`, para las copias locales de skills de Codex y sus hooks;
- la tabla de la raíz del README.

El resto de la limpieza (worktrees, ramas, stash, cuarentena y privados) se hizo fuera de Git y queda registrado en #217. No cambia el producto.
