import LegalPageLayout from "@/Components/LegalPageLayout";

export const metadata = {
  title: "Cookie Policy",
  description:
    "Cookie Policy for Verse Next (versenext.com) explaining essential, preference, and analytics cookies for visitors worldwide.",
  alternates: {
    canonical: "/cookie-policy/",
  },
  openGraph: {
    title: "Cookie Policy | Verse Next",
    description:
      "How Verse Next uses cookies and local storage to deliver fast, secure global experiences.",
    url: "https://versenext.com/cookie-policy/",
    type: "website",
    images: ["/icon-blue.png"],
  },
};

const sections = [
  {
    title: "What Are Cookies?",
    paragraphs: [
      "Cookies and similar browser storage technologies (such as localStorage) are small files stored on your device when you visit https://versenext.com. They help keep the platform secure, remember your preferences, and ensure smooth performance across sessions.",
    ],
  },
  {
    title: "Types of Cookies We Use",
    paragraphs: [
      "Verse Next uses minimal, purpose-driven cookies and browser storage:",
    ],
    bullets: [
      "Essential & Security Cookies: Required for core website navigation, authentication sessions, CSRF protection, and API security.",
      "Preference Storage: Remembers UI settings such as theme preferences or language selection for our AI assistants.",
      "Performance & Diagnostics: Helps us understand page load speed and resolve technical issues for visitors worldwide.",
    ],
  },
  {
    title: "Managing Your Cookie Preferences",
    paragraphs: [
      "You can control, block, or delete cookies at any time through your browser settings (Chrome, Edge, Safari, Firefox). Note that disabling essential cookies or storage may affect certain interactive features such as login sessions or saved preferences.",
    ],
  },
  {
    title: "Contact Us",
    paragraphs: [
      "If you have any questions about our use of cookies, please contact us at team@versenext.com.",
    ],
  },
];

export default function CookiePolicyPage() {
  return (
    <LegalPageLayout
      badge="Cookie Policy"
      title="Cookie Policy"
      subtitle="How Verse Next uses cookies and browser storage to keep your experience fast, reliable, and secure."
      currentPath="/cookie-policy"
      sections={sections}
    />
  );
}
