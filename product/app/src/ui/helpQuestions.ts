// Questions of «Ayuda» (#175): content only, the screen waits for #174. Taken from the user manual draft (#68).
// Every «label» quoted in a question or an answer names a control that exists in this version of the app, and the
// test checks it against the sources, so an answer cannot point to a screen that has not reached the florist yet.
// No contact data lives here: «Contactar a Ignacio» reads the authorized support destination from elsewhere.
export interface HelpQuestion {
  id: string;
  question: string;
  answer: string;
}

/** The first four are the ones #175 approved; the rest are candidates that Ignacio can keep or drop. */
export const HELP_QUESTIONS: readonly HelpQuestion[] = [
  {
    id: 'pendientes',
    question: '¿Dónde veo las cotizaciones que no he cerrado?',
    answer: 'En Cotizar, en «Pendientes». Para ver todas tus cotizaciones, toca «Ver todas».',
  },
  {
    id: 'compartir',
    question: '¿Cómo le mando una cotización a mi clienta?',
    answer: 'En la cotización toca «Ver tarjeta» y luego «Compartir». Cuando ya se la mandaste, toca «Ya la envié».',
  },
  {
    id: 'sin-internet',
    question: '¿Puedo trabajar sin internet?',
    answer: 'Sí. Lo que guardas se queda en este teléfono y se envía solo a tu cuenta cuando vuelve el internet. En Ajustes ves cuántos cambios faltan por enviar.',
  },
  {
    id: 'vigencia-anticipo',
    question: '¿Cómo cambio la vigencia y el anticipo de mis cotizaciones?',
    answer: 'En Ajustes, toca «Reglas de tus cotizaciones». Cambia «Días de vigencia» o «Anticipo para reservar (%)» y toca «Guardar reglas».',
  },
  {
    id: 'precios',
    question: '¿Cómo calcula MACA el precio de un ramo?',
    answer: 'Multiplica lo que te cuesta un ramo por tu costo ×. Por ejemplo, un ramo que te cuesta $200 con × 2.50 se vende en $500. Lo cambias en Ajustes, en «Precios y descuentos».',
  },
  {
    id: 'precios-sin-cuenta',
    question: '¿Por qué no me deja cambiar precios?',
    answer: 'Para cambiar precios, primero entra con tu cuenta en «Tu cuenta y este teléfono».',
  },
  {
    id: 'socia',
    question: '¿Qué ve mi socia?',
    answer: 'Lo que guardas con tu cuenta, ella también lo ve. Si todavía no entras con tu cuenta, lo que guardas se queda solo en este teléfono.',
  },
  {
    id: 'bloqueo',
    question: 'MACA se bloqueó, ¿perdí algo?',
    answer: 'No. MACA se bloquea sola cuando pasan cinco minutos sin usarla. En el teléfono toca «Desbloquear» y pon tu huella o tu PIN; en el navegador escribe tu clave.',
  },
  {
    id: 'olvide-clave',
    question: '¿Qué pasa si toco «Olvidé mi clave»?',
    answer: 'Se borra lo guardado en ese navegador, también los cambios que aún no se enviaron. Lo demás vuelve cuando entras con tu cuenta. Antes, pregunta a tu socia si tiene todo al día.',
  },
  {
    id: 'avisos',
    question: 'Me sale que hay avisos por revisar, ¿qué hago?',
    answer: 'En Ajustes toca «Abrir Tu cuenta y este teléfono» y revisa cada aviso antes de quitarlo.',
  },
  {
    id: 'apartar',
    question: '¿Cómo aparto un pedido de una cotización aceptada?',
    answer: 'En la tarjeta de la cotización toca «Convertir en pedido» y sigue los pasos para apartarlo.',
  },
];
