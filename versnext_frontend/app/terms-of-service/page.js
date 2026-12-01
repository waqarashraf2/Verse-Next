import LegalPageLayout from "@/Components/LegalPageLayout";

export const metadata = {
  title: "Terms of Service",
  description:
    "Global Terms of Service for Verse Next (versenext.com) governing website usage, AI tools, software & web development, and third-party API integrations.",
  alternates: {
    canonical: "/terms-of-service/",
  },
  openGraph: {
    title: "Terms of Service | Verse Next",
    description:
      "Terms and conditions for using Verse Next platforms, tools, and global digital services.",
    url: "https://versenext.com/terms-of-service/",
    type: "website",
    images: ["/icon-blue.png"],
  },
};

const sections = [
  {
    title: "Acceptance of Terms",
    paragraphs: [
      "By accessing https://versenext.com, using our web tools, interacting with our AI voice or chat assistants, or engaging Verse Next for software, web, SEO, marketing, or AI automation services anywhere in the world, you agree to be bound by these Terms of Service.",
    ],
  },
  {
    title: "Global Services & Scope",
    paragraphs: [
      "Verse Next provides custom technology and digital growth services internationally, including full-stack web development, SaaS engineering, mobile applications, AI voice calling and chat agents, CRM/workflow automation, SEO, and digital marketing.",
      "Specific client deliverables, timelines, service-level commitments, and pricing are governed by individual proposals, statements of work (SOW), or written agreements executed with each client.",
    ],
  },
  {
    title: "Acceptable Use",
    paragraphs: [
      "When using our website, APIs, or online utilities, you agree not to:",
    ],
    bullets: [
      "Use our services for any unlawful, fraudulent, or abusive purpose in any jurisdiction.",
      "Attempt to bypass security controls, rate limits, authentication mechanisms, or scrape protected endpoints.",
      "Transmit malicious code, spam, or unauthorized automated traffic through our AI agents or contact forms.",
      "Misrepresent your identity or authorization when connecting third-party accounts such as LinkedIn, Meta, or Google.",
    ],
  },
  {
    title: "Third-Party Platforms & Integrations",
    paragraphs: [
      "Our applications and client automations may connect to third-party platforms (including LinkedIn, Meta/Facebook, Google Workspace, and cloud AI providers). Your use of those integrations is also subject to the respective third-party platform's terms and policies. Verse Next is not responsible for outages, policy changes, or API limitations imposed by external providers.",
    ],
  },
  {
    title: "Intellectual Property",
    paragraphs: [
      "All Verse Next branding, website content, designs, source code, and proprietary AI workflows remain the intellectual property of Verse Next unless explicitly transferred or licensed to a client under a signed project agreement.",
    ],
  },
  {
    title: "Disclaimer & Limitation of Liability",
    paragraphs: [
      "Our public website, free tools, and AI assistants are provided on an \"as is\" and \"as available\" basis without warranties of any kind. To the maximum extent permitted by applicable law, Verse Next shall not be liable for any indirect, incidental, consequential, or business-interruption damages arising out of your use of our website or services.",
    ],
  },
  {
    title: "Changes & Contact",
    paragraphs: [
      "We may update these Terms of Service periodically to reflect new capabilities, legal requirements, or platform integrations. Continued use of our services after updates constitutes acceptance of the revised terms. Questions may be sent to team@versenext.com.",
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPageLayout
      badge="Terms of Service"
      title="Terms of Service"
      subtitle="Clear terms governing the use of Verse Next platforms, AI assistants, and global technology services."
      currentPath="/terms-of-service"
      sections={sections}
    />
  );
}
