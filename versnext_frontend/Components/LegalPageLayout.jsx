import Link from "next/link";
import { ArrowRight, Globe, Mail, ShieldCheck } from "lucide-react";

const legalNav = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Service", href: "/terms-of-service" },
  { label: "Data Deletion", href: "/data-deletion" },
  { label: "Cookie Policy", href: "/cookie-policy" },
];

/**
 * Shared layout for Verse Next global legal and compliance pages.
 */
export default function LegalPageLayout({
  badge = "Global Legal & Compliance",
  title,
  subtitle,
  lastUpdated = "December 1, 2026",
  currentPath,
  sections = [],
}) {
  return (
    <div className="min-h-screen bg-white">
      <section className="verse-wave-section bg-slate-50 px-4 pb-14 pt-40 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-500/15 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-600">
            <ShieldCheck size={14} />
            {badge}
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-slate-950 md:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-600">
            {subtitle}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-slate-700 shadow-xs ring-1 ring-slate-200">
              <Globe size={14} className="text-blue-600" />
              Applicable Worldwide
            </span>
            <span>Last Updated: {lastUpdated}</span>
            <span>Controller: Verse Next (versenext.com)</span>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {legalNav.map((item) => {
              const active = item.href === currentPath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[#071633] text-white shadow-sm"
                      : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-8">
          {sections.map((section, idx) => (
            <article
              key={section.title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8"
            >
              <h2 className="text-xl font-semibold text-slate-950 sm:text-2xl">
                {idx + 1}. {section.title}
              </h2>
              {section.paragraphs?.map((p, i) => (
                <p key={i} className="mt-3 text-base leading-7 text-slate-600">
                  {p}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-slate-600">
                  {section.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}

          <div className="rounded-2xl bg-[#071633] p-6 text-white sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <h2 className="text-xl font-semibold sm:text-2xl">
                  Questions or Compliance Requests?
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                  Verse Next serves businesses and users worldwide. For privacy inquiries, OAuth/API compliance questions, or data deletion requests, contact our team directly.
                </p>
                <div className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#d7a915]">
                  <Mail size={16} />
                  <a href="mailto:team@versenext.com" className="hover:underline">
                    team@versenext.com
                  </a>
                </div>
              </div>
              <Link
                href="/contact"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d7a915] px-5 py-3 text-sm font-semibold text-[#071633] transition hover:bg-[#e5b824]"
              >
                Contact Support
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
