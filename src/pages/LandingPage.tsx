import { Link, useNavigate } from 'react-router-dom'
import { TEMPLATES } from '../data/templates'
import { SAMPLES } from '../data/samples'
import { CoverThumb } from '../features/document/DocumentPages'
import { ScaledFrame } from '../components/ScaledFrame'
import { pagePixels } from '../features/document/pageSize'
import { useAppStore } from '../store/appStore'
import { GITHUB_URL } from '../data/defaults'
import { useMemo } from 'react'

const FEATURES = [
  ['Beautiful proposal templates', 'Eight original layouts with distinct type, covers, and spacing.'],
  ['Live document editing', 'Edit sections and see the proposal update as a paginated document.'],
  ['Professional PDF exports', 'Download selectable, multi-page PDFs with your branding.'],
  ['Custom branding', 'Add a logo, cover image, colors, fonts, headers, and footers.'],
  ['Flexible pricing tables', 'Line items, discounts, tax, recurring fees, and packages.'],
  ['Private local storage', 'Proposals stay in this browser. Nothing is uploaded.'],
  ['Unlimited proposals', 'Create, duplicate, and export as many proposals as you need.'],
  ['No account required', 'Open the app and start writing. There is no sign-up.'],
]

const FAQS = [
  ['Is ProposalZero really free?', 'Yes. There are no subscriptions, trials, or paid export limits.'],
  ['Do I need an account?', 'No. ProposalZero does not use accounts or sign-in.'],
  ['Where are my proposals stored?', 'In this browser, using IndexedDB on your device. Clearing site data can delete them, so download backups.'],
  ['Can I upload my own logo?', 'Yes. Logos and images stay on your device and are never uploaded to a server.'],
  ['Can I customize colors and fonts?', 'Yes. Each proposal can use its own colors, fonts, margins, headers, and cover layout.'],
  ['Can I export unlimited PDFs?', 'Yes. PDF export runs in your browser and has no page or document limit imposed by ProposalZero.'],
  ['Can I use ProposalZero commercially?', 'Yes. You can use the proposals you create for client work.'],
  ['Can I access my proposals on another device?', 'Not automatically. There is no cloud sync. Export a backup and import it on the other device.'],
  ['Does ProposalZero collect my proposal data?', 'No. The app does not send proposal content anywhere. It has no analytics or tracking.'],
]

export default function LandingPage() {
  const navigate = useNavigate()
  const createFromSample = useAppStore((state) => state.createFromSample)
  const hero = useMemo(() => SAMPLES[0].build(), [])
  const size = pagePixels(hero.pageSize)

  return (
    <main>
      <section className="page-wrap hero">
        <div>
          <p className="muted">Professional proposals. Zero friction.</p>
          <h1>Win more work. Pay nothing for proposals.</h1>
          <p>Create professional business proposals, customize every detail, and download polished PDFs. No accounts, subscriptions, or complicated software.</p>
          <div className="hero-actions">
            <Link className="btn btn-accent" to="/dashboard?new=1">Create a proposal</Link>
            <Link className="btn btn-secondary" to="/templates">Explore templates</Link>
          </div>
        </div>
        <div className="preview-stage" style={{ padding: 12 }}>
          <ScaledFrame width={size.width}>
            <CoverThumb proposal={hero} />
          </ScaledFrame>
          <button
            className="btn btn-secondary"
            type="button"
            style={{ marginTop: 10, width: '100%' }}
            onClick={() => void createFromSample(SAMPLES[0].build()).then((proposal) => navigate(`/editor/${proposal.id}`))}
          >
            Open this sample in the editor
          </button>
        </div>
      </section>

      <section id="features" className="page-wrap section">
        <h2>Built for the work, not the software bill</h2>
        <p className="muted">Create beautiful business proposals without subscriptions, accounts, or limitations.</p>
        <div className="grid-4" style={{ marginTop: 24 }}>
          {FEATURES.map(([title, copy]) => (
            <article key={title} className="feature-card">
              <h3>{title}</h3>
              <p className="muted">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="page-wrap section">
        <h2>Templates with a point of view</h2>
        <div className="grid-4" style={{ marginTop: 24 }}>
          {TEMPLATES.map((template) => {
            const sample = SAMPLES.find((item) => item.templateId === template.id)?.build() ?? SAMPLES[0].build()
            sample.templateId = template.id
            sample.design = { ...sample.design, ...template.design, logoAssetId: null, coverImageAssetId: null }
            const page = pagePixels(sample.pageSize)
            return (
              <article key={template.id} className="template-card">
                <div className="template-thumb">
                  <ScaledFrame width={page.width}><CoverThumb proposal={sample} /></ScaledFrame>
                </div>
                <h3>{template.name}</h3>
                <p className="muted">{template.useCase}</p>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <Link className="btn btn-secondary btn-small" to={`/templates/${template.id}`}>Preview</Link>
                  <Link className="btn btn-accent btn-small" to={`/dashboard?template=${template.id}`}>Use template</Link>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="page-wrap section">
        <h2>How it works</h2>
        <div className="grid-3" style={{ marginTop: 24 }}>
          {['Choose a template.', 'Customize your proposal.', 'Download your PDF.'].map((step, index) => (
            <article key={step} className="feature-card">
              <div className="muted">Step {index + 1}</div>
              <h3>{step}</h3>
            </article>
          ))}
        </div>
      </section>

      <section className="page-wrap section">
        <h2>Sample proposals</h2>
        <p className="muted">Fictional companies and contacts, written as editable starting points.</p>
        <div className="grid-3" style={{ marginTop: 24 }}>
          {SAMPLES.map((sample) => (
            <article key={sample.id} className="feature-card">
              <h3>{sample.title}</h3>
              <p className="muted">{sample.client} · {sample.valueLabel}</p>
              <p>{sample.summary}</p>
              <button className="btn btn-secondary" type="button" onClick={() => void createFromSample(sample.build()).then((proposal) => navigate(`/editor/${proposal.id}`))}>
                Edit sample
              </button>
            </article>
          ))}
        </div>
      </section>

      <section id="faq" className="page-wrap section faq">
        <h2>FAQ</h2>
        {FAQS.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p className="muted">{answer}</p>
          </details>
        ))}
      </section>

      <footer className="footer">
        <div className="page-wrap" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <strong>ProposalZero</strong>
            <p className="muted">Proposals are stored locally in this browser.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/templates">Templates</Link>
            <a href="#features">Features</a>
            <Link to="/privacy">Privacy</Link>
            <a href={GITHUB_URL}>GitHub</a>
            <Link to="/license">License</Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
