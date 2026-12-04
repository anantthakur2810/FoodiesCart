import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { LAST_UPDATED, privacySections, termsSections, type LegalSection } from "../content/legal";

function LegalLayout({
  eyebrow,
  title,
  intro,
  sections,
  switchTo,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  switchTo: { to: string; label: string };
}) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:py-14">
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-ember">{eyebrow}</p>
        <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{intro}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-ink-soft">
          <span className="chip">Last updated {LAST_UPDATED}</span>
          <Link to={switchTo.to} className="font-bold text-ember hover:underline">
            {switchTo.label} →
          </Link>
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="self-start lg:sticky lg:top-24">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft/70">
            On this page
          </p>
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:border-l lg:border-line lg:pb-0 lg:pl-3">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="shrink-0 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-medium text-ink-soft transition hover:border-ember hover:text-ember lg:block lg:whitespace-normal lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-1 lg:text-xs lg:leading-snug"
              >
                {section.title}
              </a>
            ))}
          </nav>
          <div className="mt-6 hidden rounded-2xl border border-line bg-white/60 p-3.5 lg:block">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
              <ShieldCheck className="size-3.5 text-herb" /> Questions?
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
              Write to{" "}
              <a href="mailto:help@foodiescart.test" className="font-semibold text-ember hover:underline">
                help@foodiescart.test
              </a>{" "}
              and we'll reply within 30 days.
            </p>
          </div>
        </aside>

        <article>
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-28 border-b border-line py-7 first:pt-0 last:border-0">
              <h2 className="font-display text-2xl leading-tight">
                <span className="mr-2 text-base font-sans font-bold text-ember/70">{index + 1}.</span>
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-2.5 text-sm leading-relaxed text-ink-soft">
                  {paragraph}
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-3 space-y-2">
                  {section.bullets.map((item) => (
                    <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-ink-soft">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ember" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className="mt-8 rounded-2xl border border-line bg-cream-2/70 px-5 py-4 text-xs leading-relaxed text-ink-soft">
            This page is provided for transparency and is not legal advice. If you need terms for a
            commercial launch, have them reviewed by a qualified lawyer in your jurisdiction.
          </div>
        </article>
      </div>
    </div>
  );
}

export function PrivacyPolicy() {
  return (
    <LegalLayout
      eyebrow="Legal · Privacy"
      title="Privacy Policy"
      intro="What FoodiesCart collects when you browse, order or run a kitchen on the platform, why we need it, how it is protected, and the choices you have."
      sections={privacySections}
      switchTo={{ to: "/terms", label: "Read the Terms & Conditions" }}
    />
  );
}

export function TermsAndConditions() {
  return (
    <LegalLayout
      eyebrow="Legal · Terms"
      title="Terms & Conditions"
      intro="The rules for using FoodiesCart: accounts, orders and pricing, coupons, cancellations, partner responsibilities and the limits of our liability."
      sections={termsSections}
      switchTo={{ to: "/privacy", label: "Read the Privacy Policy" }}
    />
  );
}
