## Context

Más enumera Preferencias sin destino en web v1.17. La app nativa ya guarda sonido, movimiento y PIN. La web necesita las mismas preferencias del dispositivo sin tocar los datos del taller.

## Goals / Non-Goals

Preferencias en Más abre la pantalla elegida P-113 dentro del flujo F-21. La florista elige Día, Noche o Como en este dispositivo y se aplica a toda la web v1.17 al momento y al recargar mediante las clases globales night, still y amplio. Sonido, vibración, movimiento reducido y texto grande se guardan en el dispositivo. En la web los sonidos usan los archivos de assets/sounds con HTMLAudioElement (carga perezosa, volumen bajo, sin bloquear) y la vibración usa navigator.vibrate si existe; «Probar entrega» reproduce el sonido y la vibración de entrega si están activados, sin animación propia. El PIN se pide al abrir o tras 15 minutos; tras 5 intentos incorrectos espera 30 s, duplicando la espera por tandas hasta 15 minutos, guardada en localStorage. Un aviso dice que los datos locales no están cifrados. Sin PIN no hay bloqueo y siempre hay salida del PIN; «Olvidé mi PIN» solo quita el PIN si cerrar sesión terminó bien. Queda fuera lo siguiente. Cifrar datos locales, sincronizar preferencias, cambiar el sonido elegido en #116 o cambiar datos del taller. El PIN y la espera son un bloqueo de comodidad sobre datos locales sin cifrar: quien tenga el equipo y devtools puede saltarlos.

## Decisions

Guardar apariencia, sonido, vibración, movimiento reducido, texto grande y PIN solo en el dispositivo. Aplicar el tema y las preferencias a toda la web con un efecto del shell en document.documentElement (clases night, still y amplio) y escuchar la preferencia del sistema cuando se elige Como en este dispositivo. Mantener el PIN en el dispositivo con salida clara, en un diálogo modal nativo que no deja escapar el teclado ni las lectoras de pantalla. La espera por intentos se guarda en localStorage y se duplica por tandas con tope de 15 minutos. No escribir en la nube ni en los datos del taller. «Probar entrega» reproduce el sonido y la vibración de entrega con las preferencias actuales.

## Risks / Trade-offs

PIN sin salida, sonido inesperado, movimiento que ignora la preferencia del sistema o dos desbloqueos seguidos con «Máxima seguridad». Verificar recarga, espera de 15 minutos, teclado, foco, diálogo modal sobre otro diálogo y límites de movimiento reducido con datos sintéticos. El bloqueo local es de comodidad: no cifra los datos y puede saltarse con devtools.

## Migration Plan

Ocultar la pantalla web de Preferencias y volver a los valores por defecto. Al ocultar Preferencias también se quita el PIN local (o se desactiva) para no dejar un bloqueo sin forma de gestionarlo. Conservar los datos del taller sin cambios.
