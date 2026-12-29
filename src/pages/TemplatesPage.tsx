import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { TEMPLATES, templateById, isTemplateId } from '../data/templates'
import { TEMPLATE_CATEGORIES, type TemplateCategory } from '../types/proposal'
import { SAMPLES } from '../data/samples'
import { CoverThumb, DocumentPages } from '../features/document/DocumentPages'
import { ScaledFrame } from '../components/ScaledFrame'
import { pagePixels } from '../features/document/pageSize'
import { useAppStore } from '../store/appStore'
import { createBlankProposal } from '../data/defaults'

function previewProposal(templateId: string) {
  const template = isTemplateId(templateId) ? templateById(templateId) : TEMPLATES[0]
  const sample = SAMPLES.find((item) => item.templateId === template.id)?.build() ?? createBlankProposal({ templateId: template.id })
  sample.templateId = template.id
  sample.design = { ...template.design }
  return sample
}

export default function TemplatesPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const createProposal = useAppStore((state) => state.createProposal)
  const [category, setCategory] = useState<'all' | TemplateCategory>('all')
  const templates = useMemo(
    () => TEMPLATES.filter((template) => category === 'all' || template.categories.includes(category)),
    [category],
  )

  if (id && isTemplateId(id)) {
    const template = templateById(id)
    const proposal = previewProposal(id)
    const size = pagePixels(proposal.pageSize)
    return (
      <main className="page-wrap section">
        <Link to="/templates">Back to templates</Link>
        <h1>{template.name}</h1>
        <p className="muted">{template.description}</p>
        <div style={{ display: 'flex', gap: 8, margin: '16px 0' }}>
          <button className="btn btn-accent" type="button" onClick={() => void createProposal(template.id).then((created) => navigate(`/editor/${created.id}`))}>Use template</button>
        </div>
        <div className="preview-stage" style={{ padding: 12 }}>
          <ScaledFrame width={size.width}>
            <DocumentPages proposal={proposal} />
          </ScaledFrame>
        </div>
      </main>
    )
  }

  return (
    <main className="page-wrap section">
      <h1>Templates</h1>
      <p className="muted">Preview a layout, then start editing. Switching templates later keeps your content.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '16px 0' }}>
        <button className={`btn btn-small ${category === 'all' ? 'btn-accent' : 'btn-secondary'}`} type="button" onClick={() => setCategory('all')}>All</button>
        {TEMPLATE_CATEGORIES.map((item) => (
          <button key={item} className={`btn btn-small ${category === item ? 'btn-accent' : 'btn-secondary'}`} type="button" onClick={() => setCategory(item)}>{item}</button>
        ))}
      </div>
      <div className="grid-3">
        {templates.map((template) => {
          const proposal = previewProposal(template.id)
          const size = pagePixels(proposal.pageSize)
          return (
            <article key={template.id} className="template-card">
              <div className="template-thumb">
                <ScaledFrame width={size.width}><CoverThumb proposal={proposal} /></ScaledFrame>
              </div>
              <h2 style={{ fontSize: 22 }}>{template.name}</h2>
              <p className="muted">{template.useCase}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <Link className="btn btn-secondary btn-small" to={`/templates/${template.id}`}>Preview</Link>
                <button className="btn btn-accent btn-small" type="button" onClick={() => void createProposal(template.id).then((created) => navigate(`/editor/${created.id}`))}>Use template</button>
              </div>
            </article>
          )
        })}
      </div>
    </main>
  )
}
