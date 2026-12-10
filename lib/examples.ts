import type { InputType } from "./schemas";

/** Realistic sample inputs users can try. They are inputs only: every result is produced live. */
export const SAMPLES: { slug: string; title: string; kind: string; type: InputType; text: string }[] = [
  {
    slug: "bkash-otp",
    title: "“Your bKash account will be closed”",
    kind: "OTP theft",
    type: "message",
    text: "প্রিয় গ্রাহক, আপনার বিকাশ একাউন্টটি সাময়িকভাবে বন্ধ করা হয়েছে। চালু করতে এখনই আপনার PIN ও OTP কোডটি 01829-447102 নম্বরে পাঠান। - bKash Support",
  },
  {
    slug: "parcel-fee",
    title: "Parcel held for an unpaid fee",
    kind: "Delivery SMS",
    type: "message",
    text: "BD Post: Your parcel BD48219 is on hold due to unpaid customs fee 48 Tk. Pay within 24h or it will be returned: http://bdpost-track-pay.top/p/48219",
  },
  {
    slug: "lookalike-link",
    title: "A PayPal login link",
    kind: "Phishing",
    type: "link",
    text: "http://paypa1-secure-login.xyz/account/verify",
  },
  {
    slug: "job-offer",
    title: "Earn 5,000 Tk a day liking videos",
    kind: "Job / task scam",
    type: "message",
    text: "Hello! We are hiring part-time staff. Just like YouTube videos and earn 3000-5000 Tk daily. No experience needed. Contact our HR on WhatsApp: +62 812 5521 7730",
  },
  {
    slug: "official-link",
    title: "A Google security page",
    kind: "Looks fine",
    type: "link",
    text: "https://myaccount.google.com/security",
  },
];
