import LegalPageLayout from "@/Components/LegalPageLayout";

export const metadata = {
  title: "Privacy Policy",
  description:
    "Global Privacy Policy for Verse Next (versenext.com) covering worldwide clients, AI voice & chat agents, web/SaaS platforms, and third-party API integrations (LinkedIn, Meta, Google).",
  alternates: {
    canonical: "/privacy-policy/",
  },
  openGraph: {
    title: "Privacy Policy | Verse Next",
    description:
      "How Verse Next collects, uses, and protects personal and business data worldwide.",
    url: "https://versenext.com/privacy-policy/",
    type: "website",
    images: ["/icon-blue.png"],
  },
};

const sections = [
  {
    title: "Global Scope & Who We Are",
    paragraphs: [
      "Verse Next (https://versenext.com) is an international AI, software, web development, SEO, and digital automation company serving clients and users worldwide across North America, Europe, the United Kingdom, the Middle East, Asia-Pacific, and Pakistan.",
      "This Privacy Policy explains how we collect, process, store, and safeguard personal and business information when you visit our website, use our online tools, interact with our AI voice or chat assistants, or connect third-party applications and APIs with our services.",
    ],
  },
  {
    title: "Information We Collect",
    paragraphs: [
      "Depending on how you interact with Verse Next, we may collect the following categories of information:",
    ],
    bullets: [
      "Contact & Business Details: Name, email address, phone number, company name, project requirements, and preferred consultation times submitted through our forms or booking flows.",
      "Account Information: Login credentials and profile details when you register for a Verse Next account or client portal.",
      "AI Voice & Chat Interactions: Text messages, voice transcripts, and session metadata provided during live conversations with our AI assistants (such as Daniyal) to answer questions and schedule discovery calls.",
      "Third-Party OAuth & API Data: When you explicitly authorize integrations with platforms such as LinkedIn, Meta (Facebook/Instagram), Google Workspace/Calendar, or CRM systems, we only access the specific scopes and profile/page data required to deliver your requested automation.",
      "Technical & Usage Data: IP address, browser type, device characteristics, pages visited, and diagnostic logs used to maintain security and performance.",
    ],
  },
  {
    title: "How We Use Your Information",
    paragraphs: [
      "We process personal data strictly for legitimate business purposes and only to the extent necessary:",
    ],
    bullets: [
      "To respond to inquiries, prepare project proposals, and deliver custom software, web, SEO, marketing, and AI automation services worldwide.",
      "To operate, maintain, and improve our AI voice calling agents, live chat assistants, and free online utilities.",
      "To execute authorized third-party API workflows (such as CRM syncing, calendar scheduling, or social/marketing automation) on your behalf.",
      "To prevent fraud, enforce our Terms of Service, and comply with applicable international laws and platform developer policies.",
      "We never sell, rent, or trade your personal data or OAuth tokens to third parties.",
    ],
  },
  {
    title: "Third-Party Integrations (LinkedIn, Meta, Google & AI Providers)",
    paragraphs: [
      "Our solutions and applications may integrate with external platforms including LinkedIn APIs, Meta/Facebook APIs, Google APIs, and cloud AI providers. Access tokens and authorized data obtained via OAuth are stored securely, used solely for the functionality you enabled, and never shared with unauthorized third parties.",
      "For Google APIs, our use and transfer of information adheres to applicable Google API Services User Data Policy requirements. For LinkedIn and Meta integrations, we comply with their respective Developer Terms and Data Protection policies.",
    ],
  },
  {
    title: "International Data Transfers & Security",
    paragraphs: [
      "Because Verse Next operates globally, your information may be processed on secure cloud servers located outside your country of residence. We implement industry-standard safeguards—including HTTPS/TLS encryption in transit, access controls, and environment isolation—to protect data against unauthorized access, alteration, or disclosure.",
    ],
  },
  {
    title: "Data Retention",
    paragraphs: [
      "We retain personal and project data only for as long as necessary to fulfill the purposes outlined in this policy, maintain active client engagements, or satisfy legal, accounting, and security obligations. When data is no longer needed, it is securely deleted or anonymized.",
    ],
  },
  {
    title: "Your Global Privacy Rights (GDPR, UK GDPR, CCPA & International)",
    paragraphs: [
      "Regardless of where you are located in the world, you have the right to:",
    ],
    bullets: [
      "Request access to the personal data we hold about you.",
      "Request correction of inaccurate or incomplete information.",
      "Request deletion of your personal data and connected integration records (see our Data Deletion page at /data-deletion).",
      "Withdraw consent or disconnect third-party OAuth access at any time.",
      "Object to or restrict certain processing activities where applicable under GDPR, UK GDPR, CCPA/CPRA, or local privacy laws.",
    ],
  },
  {
    title: "Contact Us",
    paragraphs: [
      "If you have any questions about this Privacy Policy, wish to exercise your privacy rights, or need to reach our data protection contact, please email us at team@versenext.com or visit https://versenext.com/contact.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      badge="Privacy Policy"
      title="Privacy Policy"
      subtitle="Transparent data protection standards for Verse Next clients, app users, and API integrations worldwide."
      currentPath="/privacy-policy"
      sections={sections}
    />
  );
}
