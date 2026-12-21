# E-636 · Retrato privado y Contactar

[Encargo #636](https://github.com/IgnacioBarEsp/maca-cotizador/issues/636) · 20 de diciembre de 2026

El retrato y el usuario de Instagram se leen y guardan en la ficha. La prueba del repositorio incluye valores previos, cambios, retirada explícita y una edición antigua que omite ambos campos. Los 79 casos de repositorio y ficha pasaron. Los 12 casos del Worker de permisos y respaldo pasaron. El respaldo diario recupera el retrato. El mensual omite los campos personales.

La revisión independiente sobre `16682005` y el export `index-994499cb82203480aa5068870a1fda65.js` cerró el fallo de lectura y guardado y el foco al regresar a la ficha. Edge de escritorio y WebKit a 360 × 800 comprobaron la retirada, Deshacer, la confirmación del servidor y el JPEG exacto tras recargar. Con texto al 200 % y activación por teclado, «Foto recuperada.» recibe foco y queda dentro de pantalla con anillo visible. El destino de Instagram se comprobó interceptando la apertura. Se usaron datos ficticios.

La prueba de iPhone físico está diferida por decisión de Ignacio. La publicación del lector compatible se verifica en #640.
