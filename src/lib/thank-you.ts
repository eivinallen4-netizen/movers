/*
 * The thank-you page (/thank-you) that <OfferForm> opens once a lead is in. The form leaves what the page
 * should say in sessionStorage, so the customer's name never goes in the URL.
 */

export const THANK_YOU_PATH = "/thank-you";
export const THANK_YOU_KEY = "thank-you";

export type ThankYou = {
  /** First name, as typed on the form. */
  first: string;
  /** What happens next, the same line the form used to show. */
  message: string;
  /** The walk-through offer: the steps talk about the walk-through instead of a quote call. */
  walkthrough: boolean;
};
