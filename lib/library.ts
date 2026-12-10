export type Article = {
  slug: string;
  category: string;
  title: string;
  dek: string;
  readMins: number;
  signs: string[];
  example: string;
  todo: string[];
  body: string[];
};

export const ARTICLES: Article[] = [
  {
    slug: "phishing",
    category: "Phishing",
    title: "Fake login pages that copy real ones",
    dek: "A message pushes you to “verify” an account on a page that looks right but sits on someone else's domain.",
    readMins: 3,
    signs: [
      "The domain is slightly off: paypa1.com, bkash-verify.top, facebook-security.help",
      "Urgency: “within 24 hours or your account is closed”",
      "It asks for your password, PIN or OTP",
      "The link came by SMS, WhatsApp or email rather than from the app itself",
    ],
    example: "Your Facebook page will be removed for copyright violation. Appeal now: meta-appeal-center.com/form",
    todo: [
      "Don't enter anything. Close the page.",
      "Open the app or type the official address yourself.",
      "If you already typed a password, change it now and turn on two-step verification.",
    ],
    body: [
      "Phishing works because the page looks exactly like the real thing. The logo, colours and wording are copied. The one thing a scammer can't copy is the domain name, the part just before the first single slash.",
      "Read the domain from right to left. In “bkash.com.verify-user.top”, the real domain is “verify-user.top”, not bKash. Everything to the left of it can be set to anything the owner likes.",
      "New domains are a strong warning sign. Most phishing sites are registered days before the campaign and abandoned within weeks. Revscam looks up the registration date for every link you check.",
    ],
  },
  {
    slug: "mobile-banking",
    category: "Mobile banking",
    title: "bKash, Nagad and Rocket PIN and OTP scams",
    dek: "Callers or messages pretend to be from your mobile wallet and ask for your PIN or the code you just received.",
    readMins: 3,
    signs: [
      "Anyone asking for your PIN or OTP, for any reason",
      "“I sent money to your number by mistake, please send it back”",
      "Calls from ordinary 01x mobile numbers claiming to be customer care",
      "Threats that your account will be blocked",
    ],
    example: "আপনার বিকাশ একাউন্ট বন্ধ হয়ে যাবে। চালু রাখতে PIN ও OTP এই নম্বরে পাঠান।",
    todo: [
      "Never share a PIN or OTP. No real employee will ever ask for it.",
      "Check your balance in the app. A “mistaken transfer” usually never happened.",
      "Call the official helpline: bKash 16247, Nagad 16167, Rocket 16216.",
    ],
    body: [
      "The OTP is the last lock on your account. Whoever has it can move your money. That's why every scam in this category ends with the same request: tell me the code.",
      "The “wrong transfer” trick sends you a fake SMS that looks like a bKash credit, then calls in a panic asking for the money back. Your real balance hasn't changed.",
      "Official customer care only calls from short helpline numbers, and even they never ask for your PIN.",
    ],
  },
  {
    slug: "delivery-sms",
    category: "Delivery SMS",
    title: "“Your parcel is on hold” messages",
    dek: "A small fee for a parcel you may or may not be expecting, paid through a link.",
    readMins: 2,
    signs: [
      "A tiny fee (30–150 Tk) to “release” or “reschedule” a parcel",
      "A link that isn't the courier's real website",
      "No order number you recognise",
    ],
    example: "Your parcel BD48219 is on hold due to unpaid fee 48 Tk. Pay now: bdpost-track-pay.top",
    todo: [
      "Track parcels only in the shop's app or on the courier's official site.",
      "Don't pay fees through a link in an SMS.",
      "If you entered card details, call your bank to block the card.",
    ],
    body: [
      "The fee is small on purpose. It feels too small to be a scam. The real goal is the card number, or a wallet PIN, that you type to pay it.",
      "These messages are sent in bulk, so many people receive them while they really are waiting for a parcel.",
    ],
  },
  {
    slug: "job-scams",
    category: "Job offers",
    title: "Easy money for liking videos",
    dek: "“Task” jobs pay a little at first, then ask you to deposit money to unlock bigger tasks.",
    readMins: 3,
    signs: [
      "High pay for trivial work: liking, rating, reviewing",
      "Recruiters on WhatsApp or Telegram, often with foreign numbers",
      "You must pay a deposit, a training fee or a “recharge” to continue",
    ],
    example: "Part-time job! Earn 3000-8000 Tk daily just liking YouTube videos. Contact HR on WhatsApp.",
    todo: [
      "Real employers never charge you to work.",
      "Stop once a deposit is mentioned, even after receiving small payouts.",
      "Report the number on WhatsApp and to the CID Cyber Police Centre.",
    ],
    body: [
      "The first payouts are real, to build trust. The trap closes when you're asked to “top up” to withdraw your earnings. The balance on screen is just a number on their website.",
    ],
  },
  {
    slug: "investment",
    category: "Investment",
    title: "Guaranteed returns and crypto “signals”",
    dek: "Groups promising fixed weekly profits from crypto, forex or a secret trading bot.",
    readMins: 3,
    signs: [
      "Guaranteed or fixed returns, such as “40% every week”",
      "Pressure to invest quickly: “only 5 seats left”",
      "Screenshots of other people's profits as proof",
      "Withdrawals that need an extra fee or tax first",
    ],
    example: "Invest 10,000 Tk in our crypto signal group and get guaranteed 40% profit every week.",
    todo: [
      "No legitimate investment guarantees high returns.",
      "Don't send more money to unlock a withdrawal.",
      "Keep records and report to the police and your bank.",
    ],
    body: [
      "Real investments carry risk, and honest sellers say so. A guarantee is the clearest sign that the “returns” are paid from new victims' deposits until the scheme disappears.",
    ],
  },
  {
    slug: "romance",
    category: "Romance",
    title: "A new online friend who needs money",
    dek: "Weeks of friendly chat, then an emergency, a stuck gift parcel or an investment “opportunity”.",
    readMins: 3,
    signs: [
      "They can't video call, or the video always fails",
      "A profession abroad: army doctor, engineer on an oil rig",
      "A gift parcel held at customs that needs a fee",
      "They steer you to invest on a platform they know",
    ],
    example: "Hi dear, I sent you a gift box with gold and dollars. Customs needs 25,000 Tk to release it.",
    todo: [
      "Never send money to someone you haven't met in person.",
      "Reverse-search their profile photos.",
      "Talk to a friend or family member before acting. Scammers rely on secrecy.",
    ],
    body: [
      "These scams are patient. The emotional connection is the tool. When the request for money comes, it's framed as a one-time emergency, but it rarely stops at one.",
    ],
  },
  {
    slug: "fake-shops",
    category: "Fake shops",
    title: "Facebook shops with impossible prices",
    dek: "New pages selling phones and gadgets far below market price, advance payment only.",
    readMins: 2,
    signs: [
      "Prices 50% or more below every other seller",
      "No cash on delivery: “advance payment only via bKash”",
      "The page is new, or recently renamed",
      "Comments are turned off or all look alike",
    ],
    example: "Flash sale! iPhone 17 Pro only 18,999 Tk. Advance payment on bKash only.",
    todo: [
      "Prefer cash on delivery or well-known marketplaces.",
      "Check the page's history under Page transparency.",
      "Search the page name together with the word “scam”.",
    ],
    body: [
      "Once the advance arrives, the seller blocks you or invents a new delivery fee. Pages are often bought, renamed and reused, so check how old the page really is.",
    ],
  },
];

export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);
