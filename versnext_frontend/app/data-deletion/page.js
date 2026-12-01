import LegalPageLayout from "@/Components/LegalPageLayout";

export const metadata = {
  title: "Data Deletion Instructions",
  description:
    "How to request deletion of your personal data, AI call/chat logs, or connected LinkedIn, Meta, and Google app data from Verse Next.",
  alternates: {
    canonical: "/data-deletion/",
  },
  openGraph: {
    title: "Data Deletion Instructions | Verse Next",
    description:
      "Step-by-step instructions to delete your account and integration data from Verse Next.",
    url: "https://versenext.com/data-deletion/",
    type: "website",
    images: ["/icon-blue.png"],
  },
};

const sections = [
  {
    title: "Your Right to Data Deletion",
    paragraphs: [
      "Verse Next respects the privacy of all users and clients worldwide. Whether you interacted with our website, spoke with our AI voice/chat agent, submitted a project inquiry, or authorized an app integration (such as Meta/Facebook, LinkedIn, or Google), you may request permanent deletion of your data at any time.",
    ],
  },
  {
    title: "How to Submit a Deletion Request",
    paragraphs: [
      "To request complete removal of your personal data and any associated OAuth/integration records, follow these steps:",
    ],
    bullets: [
      "Send an email to team@versenext.com with the subject line: \"Data Deletion Request\".",
      "Include the name, email address, phone number, or platform account identifier associated with your interaction or connected app.",
      "Optionally specify whether you want all records deleted or only specific conversation/integration logs.",
    ],
  },
  {
    title: "Revoking Third-Party App Access (Meta, LinkedIn, Google)",
    paragraphs: [
      "In addition to contacting us, you can immediately revoke our application's access from your third-party account settings:",
    ],
    bullets: [
      "LinkedIn: Go to Settings & Privacy -> Data privacy -> Permitted services -> Remove the Verse Next app.",
      "Meta / Facebook: Go to Settings & Privacy -> Settings -> Apps and Websites -> Select Verse Next -> Remove.",
      "Google: Go to Google Account -> Security -> Your connections to third-party apps & services -> Remove Verse Next.",
    ],
  },
  {
    title: "Verification & Processing Timeline",
    paragraphs: [
      "Once we receive your request, we will verify your identity to protect against unauthorized deletions and permanently erase your personal records from our active databases within 7 to 30 days (unless retention is required by law). You will receive a confirmation email once deletion is complete.",
    ],
  },
];

export default function DataDeletionPage() {
  return (
    <LegalPageLayout
      badge="Data Deletion"
      title="Data Deletion Instructions"
      subtitle="Simple, transparent steps to permanently delete your personal information and connected app data from Verse Next."
      currentPath="/data-deletion"
      sections={sections}
    />
  );
}
