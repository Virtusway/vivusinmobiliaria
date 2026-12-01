export type FormVariant = 'contactForm' | 'tabForm' | 'rrhhForm';

export const formMessages = {
  es: {
    reference: 'Referencia',
    rateLimited: 'Has enviado demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.',
    pending: 'Enviando...',
    success: 'Hemos recibido tu mensaje.',
    failed: 'No se pudo enviar el mensaje. Inténtalo de nuevo en unos minutos.',
    invalid: 'Revisa los campos obligatorios y acepta los términos y condiciones.',
    back: 'Volver al formulario',
    successPath: '/gracias/',
  },
  en: {
    reference: 'Reference',
    rateLimited: 'Too many requests. Please wait a minute and try again.',
    pending: 'Sending...',
    success: 'We have received your message.',
    failed: 'Your message could not be sent. Please try again in a few minutes.',
    invalid: 'Check the required fields and accept the terms and conditions.',
    back: 'Return to the form',
    successPath: '/en/thanks/',
  },
  ca: {
    reference: 'Referència',
    rateLimited: 'Has enviat massa sol·licituds. Espera un minut i torna-ho a provar.',
    pending: 'Enviant...',
    success: 'Hem rebut el teu missatge.',
    failed: 'No s’ha pogut enviar el missatge. Torna-ho a provar d’aquí a uns minuts.',
    invalid: 'Revisa els camps obligatoris i accepta els termes i condicions.',
    back: 'Torna al formulari',
    successPath: '/ca/gracies/',
  },
  fr: {
    reference: 'Référence',
    rateLimited: 'Vous avez envoyé trop de demandes. Patientez une minute et réessayez.',
    pending: 'Envoi...',
    success: 'Nous avons bien reçu votre message.',
    failed: 'Votre message n’a pas pu être envoyé. Réessayez dans quelques minutes.',
    invalid: 'Vérifiez les champs obligatoires et acceptez les conditions générales.',
    back: 'Retour au formulaire',
    successPath: '/fr/merci/',
  },
};
