/**
 * Purchases have no right of withdrawal. Ley 19.496, article 3 bis b), allows it for services bought online if the buyer
 * is told before paying; Decreto 52 of 2022 (Economía) asks for the words "derecho a retracto", next to the price and
 * not smaller than it, and in the conditions of sale. The API keeps this version with each order: change it with any of the texts.
 */
export const WITHDRAWAL_VERSION = '2026-12-28'
export const NO_WITHDRAWAL = 'Esta compra no tiene derecho a retracto.'
export const NO_REFUND = 'Si cambias de opinión después de pagar, no hay devolución.'
export const OTHER_RIGHTS = 'Conservas tus demás derechos como consumidor, por ejemplo, si el servicio falla o hubo un cobro equivocado.'
export const ACCEPT = 'Entiendo y acepto que esta compra no tiene derecho a retracto.'
