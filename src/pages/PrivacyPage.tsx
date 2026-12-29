export default function PrivacyPage() {
  return (
    <main className="page-wrap section">
      <h1>Privacy</h1>
      <p>ProposalZero is a browser application. Proposal text, client details, pricing, and uploaded images are stored on your device in IndexedDB. Lightweight preferences such as theme and default currency are stored in localStorage.</p>
      <p>The app does not create accounts, does not run a server for your documents, and does not send proposal content to ProposalZero or any other service. There is no analytics or advertising tracker in the application.</p>
      <p>Because data stays in this browser, it does not automatically appear on another device. Clearing site data, using a private window, or resetting the browser profile can delete proposals. Export a backup if you need a copy outside this browser.</p>
      <p>PDF files and JSON backups are created on your device when you choose to download them. Those files then live wherever you save them.</p>
      <p>Sample proposals use fictional companies and contact details.</p>
    </main>
  )
}

export function LicensePage() {
  return (
    <main className="page-wrap section">
      <h1>License</h1>
      <p>ProposalZero original source code is released under the MIT License. Copyright ProposalZero contributors.</p>
      <p>Bundled fonts are licensed under the SIL Open Font License. Third-party libraries keep their own licenses, including React, Vite, and the PDF renderer.</p>
    </main>
  )
}
