export type LegalSection = {
  id: string;
  title: string;
  body: string[];
  bullets?: string[];
};

export const LAST_UPDATED = "4 December 2026";

export const privacySections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: [
      "FoodiesCart operates this ordering and delivery platform, which connects customers with independent restaurant kitchens and lets those kitchens manage their own menus and orders. In this policy, “we”, “us” and “our” mean FoodiesCart.",
      "For any question about this policy or your data, contact us at help@foodiescart.test.",
    ],
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: [
      "We only ask for what an order needs. We do not run advertising trackers or sell personal data. We do not process card numbers or UPI credentials — the payment method you choose is stored only as a label (cash on delivery, UPI or card) so the restaurant and rider know what to expect.",
      "Depending on how you use FoodiesCart, we collect:",
    ],
    bullets: [
      "Account details: your name, email address and a password, stored only as an Argon2id hash",
      "Contact and delivery details: an optional phone number, your saved address, and the address and number you enter at checkout",
      "Order data: items, quantities, prices, coupon codes, payment method and the full status timeline, including any note you add",
      "Restaurant details: restaurant and owner name, contact email, phone, kitchen address, menu items and prices",
      "Technical data: an essential session cookie, plus the IP address and browser user agent used to rate-limit sign-in attempts and block abuse; server logs are kept for operational and security purposes",
    ],
  },
  {
    id: "how-we-use-it",
    title: "How we use your information",
    body: ["We use the information described above to:"],
    bullets: [
      "Prepare, price, confirm and deliver your orders, and show you live tracking",
      "Keep a history of your orders and let you reorder",
      "Sign you in securely and keep customer and restaurant accounts separate",
      "Validate coupons and recalculate totals on our server so prices cannot be tampered with",
      "Detect fraud, abuse and automated attacks, including rate-limiting repeated sign-in attempts",
      "Show restaurant partners the details they need to cook and hand over an order",
      "Meet legal, accounting and food-safety obligations",
    ],
  },
  {
    id: "cookies",
    title: "Cookies and sessions",
    body: [
      "FoodiesCart uses two essential cookies and nothing else: fc_session for customer accounts and fc_store_session for restaurant accounts. They hold a random session token that identifies you to our server.",
      "Both cookies are HttpOnly (unreadable by JavaScript), SameSite=Lax, expire after 7 days, and are marked Secure when the site is served over HTTPS. We store only a SHA-256 hash of each token, so the database cannot be used to hijack a session.",
      "We do not use analytics, advertising or cross-site tracking cookies. Clearing these cookies or signing out ends your session immediately.",
    ],
  },
  {
    id: "sharing",
    title: "When we share data",
    body: [
      "We do not sell personal data or share it for advertising. We share only what is necessary:",
      "Web fonts are loaded from Google Fonts, which receives the IP address of the browser requesting them. Dish photography is stored on our own server; the credits page links to Wikimedia Commons, which is only contacted if you open a credit link.",
    ],
    bullets: [
      "With the restaurant fulfilling your order: your name, phone number, delivery address and order note",
      "With our hosting and infrastructure provider, which stores the application database and serves the site",
      "With authorities where we are legally required to do so",
      "With a successor entity if the service is transferred, under the same commitments",
    ],
  },
  {
    id: "security",
    title: "How we protect it",
    body: [
      "Passwords are hashed with Argon2id and are never stored or logged in readable form. Session tokens are hashed at rest and delivered in HttpOnly cookies. Every state-changing request is checked against its origin to block cross-site forgery.",
      "Customer and restaurant accounts have separate sessions and separate permissions: a customer session cannot read or change another customer's order, and only the restaurant that owns an order can advance its status. Database access uses parameterised queries, and sign-in, registration and coupon endpoints are rate-limited.",
      "The site sends a strict Content-Security-Policy, frame-ancestors 'none', nosniff and a restrictive referrer policy, and uses HSTS when served over HTTPS. No system is perfectly secure, so if you believe you have found a vulnerability, please email help@foodiescart.test before disclosing it publicly.",
    ],
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: [
      "Account details and order records are kept while your account is active, and for up to 12 months afterwards where we need them for dispute resolution, fraud prevention or legal records. Sessions expire automatically after 7 days, and expired sessions are deleted.",
      "Rate-limit counters live in memory and are discarded within minutes. You can ask us to delete your account and associated personal data at any time, subject to records we must keep by law.",
    ],
  },
  {
    id: "your-rights",
    title: "Your choices and rights",
    body: [
      "You can view and correct your name, phone number and saved address at any time from your account page, and you can sign out to end your session.",
      "Subject to applicable law, you may also request access to the personal data we hold about you, a portable copy, correction of inaccurate data, deletion, or restriction of processing. Email help@foodiescart.test from the address on your account and we will respond within 30 days. You may also complain to your local data-protection authority.",
    ],
  },
  {
    id: "children",
    title: "Children",
    body: [
      "FoodiesCart is intended for people aged 18 and over. We do not knowingly collect personal data from children. If you believe a child has created an account, contact us and we will remove it.",
    ],
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: [
      "If we change how we handle personal data we will update this page and the date at the top. Material changes will be highlighted on the site before they take effect.",
    ],
  },
  {
    id: "contact",
    title: "Contact us",
    body: [
      "Privacy questions, access requests and security reports: help@foodiescart.test. You can also write to the FoodiesCart privacy team, 12 Lantern Lane, Koramangala, Bengaluru 560095, India.",
    ],
  },
];

export const termsSections: LegalSection[] = [
  {
    id: "agreement",
    title: "Agreement to these terms",
    body: [
      "These terms govern your use of FoodiesCart, including browsing menus, placing orders and operating a restaurant account. By using the site or placing an order you agree to them. If you do not agree, please do not use the service.",
      "These terms sit alongside our Privacy Policy, which explains how we handle personal data.",
    ],
  },
  {
    id: "service",
    title: "What FoodiesCart is",
    body: [
      "FoodiesCart is a marketplace. We provide the ordering, pricing, coupon and tracking platform; the food is prepared and handed over by independent restaurant kitchens, who are responsible for their own menus, ingredients, hygiene and licences.",
      "Demonstration notice: this deployment is a working demonstration of the FoodiesCart platform. Orders are validated, priced, stored and tracked exactly as in production, but no food is prepared or delivered and no money is collected. Card and UPI options are labels only and never ask for payment credentials.",
    ],
  },
  {
    id: "accounts",
    title: "Accounts and security",
    body: [
      "You must give accurate information when you register and keep it up to date. You are responsible for activity carried out with your account and for keeping your password confidential. Tell us immediately if you suspect unauthorised access.",
      "Customer accounts and restaurant accounts are separate. Restaurant accounts are for authorised representatives of the restaurant only, and access may be suspended if the restaurant is sold, closed or in breach of these terms.",
    ],
  },
  {
    id: "orders",
    title: "Orders and pricing",
    body: [
      "Placing an order is an offer to buy. The order becomes binding when the restaurant confirms it; until then it may be rejected, for example if the kitchen closes or an item sells out.",
      "Prices, delivery fees, taxes and any discount are shown before you confirm. Totals are recalculated on our server from current menu data, so the amount recorded is the amount that applies. Menu prices and availability can change at any time.",
      "Minimum order values and delivery fees are set by each restaurant and shown on its page. We may cancel an order and refund any amount taken where a pricing error is obvious or where fraud is suspected.",
    ],
  },
  {
    id: "coupons",
    title: "Coupons and discounts",
    body: [
      "Coupon codes are subject to the conditions shown with them: minimum order value, maximum discount, expiry date and redemption limits. One coupon applies per order unless stated otherwise, and codes cannot be exchanged for cash.",
      "We may withdraw or cancel a coupon, and reverse an order discount, where a code is used in breach of its conditions, is shared publicly without permission, or is used through automated or duplicate accounts.",
    ],
  },
  {
    id: "delivery",
    title: "Delivery and tracking",
    body: [
      "Delivery times are estimates and depend on the kitchen, weather and traffic. You are responsible for providing a complete, accurate address and a reachable phone number; delays or failed deliveries caused by incorrect details are not our responsibility.",
      "Tracking shows the status recorded by the restaurant. An order marked delivered means it was handed over at the address you gave.",
    ],
  },
  {
    id: "cancellations",
    title: "Cancellations and refunds",
    body: [
      "You can cancel an order yourself while it is still marked as placed or confirmed. Once the kitchen has started preparing it, cancellation is at the restaurant's discretion — contact them directly.",
      "If an order is cancelled before preparation, any amount taken is refunded to the original payment method. If food arrives damaged, incomplete or not as described, contact us within 24 hours with your order code and we will investigate with the restaurant.",
    ],
  },
  {
    id: "partners",
    title: "Restaurant partners",
    body: [
      "Restaurants must hold the licences and permits required to prepare and sell their food, keep menu descriptions, prices and availability accurate, and handle orders honestly — including advancing an order's status only when the step has actually happened.",
      "Partners are independent businesses and are solely responsible for the food they sell, allergen information, packaging and food-safety compliance. Commission, payout and termination terms are set out in the separate partner agreement.",
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: ["You agree not to:"],
    bullets: [
      "Place fraudulent, duplicate or automated orders, or attempt to obtain coupons by creating multiple accounts",
      "Probe, scan or attempt to breach the security of the site, or interfere with other users' access",
      "Use abusive, threatening or unlawful language in order notes or account details",
      "Impersonate another person or restaurant",
      "Copy, scrape or resell the site's content, menus or photography without permission",
    ],
  },
  {
    id: "content",
    title: "Content and photography",
    body: [
      "Dish photography comes from Wikimedia Commons and is used under the licence shown for each image on our credits page. Restaurant names, logos and menu text remain the property of their owners.",
      "The FoodiesCart name, design and code are our property. You may not reuse them commercially without written permission.",
    ],
  },
  {
    id: "liability",
    title: "Liability",
    body: [
      "The service is provided on an “as is” basis. To the extent permitted by law, we are not liable for indirect or consequential losses, or for the acts or omissions of independent restaurants, including the quality or safety of food.",
      "Nothing in these terms limits liability that cannot lawfully be limited, including your statutory consumer rights.",
    ],
  },
  {
    id: "changes-termination",
    title: "Changes and termination",
    body: [
      "We may update the service, prices, features or these terms from time to time and will publish the new date at the top of this page. Continued use after a change means you accept the updated terms.",
      "We may suspend or close an account that breaches these terms or creates risk for other users, restaurants or the platform.",
    ],
  },
  {
    id: "law",
    title: "Governing law",
    body: [
      "These terms are governed by the laws of India. Disputes are subject to the exclusive jurisdiction of the courts of Bengaluru, Karnataka.",
    ],
  },
  {
    id: "contact-terms",
    title: "Contact",
    body: [
      "Questions about these terms or an order: help@foodiescart.test, or FoodiesCart, 12 Lantern Lane, Koramangala, Bengaluru 560095, India.",
    ],
  },
];
