import type { DesignSettings, TemplateCategory, TemplateId } from '../types/proposal'

export interface TemplateDefinition {
  id: TemplateId
  name: string
  useCase: string
  description: string
  categories: TemplateCategory[]
  design: DesignSettings
}

function design(partial: Partial<DesignSettings> & Pick<DesignSettings, 'headingFont' | 'bodyFont' | 'primaryColor' | 'coverLayout'>): DesignSettings {
  return {
    secondaryColor: '#18181B',
    backgroundColor: '#FFFFFF',
    textColor: '#18181B',
    mutedColor: '#57534E',
    headingSize: 28,
    bodySize: 11,
    sectionSpacing: 18,
    marginMm: 18,
    logoPlacement: 'left',
    headerText: '',
    footerText: '',
    showPageNumbers: true,
    showHeader: true,
    showFooter: true,
    tableAppearance: 'lined',
    coverImageAssetId: null,
    logoAssetId: null,
    ...partial,
  }
}

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'minimal',
    name: 'Minimal',
    useCase: 'Independent consultants',
    description: 'Black-and-white editorial layout with quiet typography and generous margins.',
    categories: ['consulting', 'freelance'],
    design: design({
      headingFont: 'Source Serif 4',
      bodyFont: 'Manrope',
      primaryColor: '#18181B',
      secondaryColor: '#52525B',
      coverLayout: 'classic',
      headingSize: 30,
      tableAppearance: 'minimal',
    }),
  },
  {
    id: 'studio',
    name: 'Studio',
    useCase: 'Creative agencies',
    description: 'Bold type, a strong cover band, and room for project imagery.',
    categories: ['agency', 'creative'],
    design: design({
      headingFont: 'Space Grotesk',
      bodyFont: 'DM Sans',
      primaryColor: '#111827',
      secondaryColor: '#EA580C',
      backgroundColor: '#FFFBF7',
      coverLayout: 'band',
      headingSize: 32,
      logoPlacement: 'left',
      tableAppearance: 'striped',
    }),
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    useCase: 'B2B firms and SaaS teams',
    description: 'Structured corporate pages with clear hierarchy and formal tables.',
    categories: ['corporate', 'technology'],
    design: design({
      headingFont: 'IBM Plex Sans',
      bodyFont: 'IBM Plex Sans',
      primaryColor: '#1E3A5F',
      secondaryColor: '#0F172A',
      backgroundColor: '#FFFFFF',
      coverLayout: 'split',
      headingSize: 26,
      tableAppearance: 'lined',
    }),
  },
  {
    id: 'executive',
    name: 'Executive',
    useCase: 'Formal advisory work',
    description: 'Restrained serif typography and a centered, formal cover.',
    categories: ['consulting', 'corporate'],
    design: design({
      headingFont: 'Libre Baskerville',
      bodyFont: 'Source Serif 4',
      primaryColor: '#1C1917',
      secondaryColor: '#44403C',
      backgroundColor: '#FFFcf8',
      coverLayout: 'centered',
      headingSize: 28,
      marginMm: 22,
      logoPlacement: 'center',
      tableAppearance: 'minimal',
    }),
  },
  {
    id: 'digital',
    name: 'Digital',
    useCase: 'Software, web, and automation',
    description: 'Technology-forward layout with a framed cover and compact grids.',
    categories: ['technology', 'freelance'],
    design: design({
      headingFont: 'Outfit',
      bodyFont: 'Manrope',
      primaryColor: '#0F766E',
      secondaryColor: '#134E4A',
      backgroundColor: '#F8FAFC',
      coverLayout: 'frame',
      headingSize: 28,
      tableAppearance: 'lined',
    }),
  },
  {
    id: 'builder',
    name: 'Builder',
    useCase: 'Contractors and home services',
    description: 'Practical pages with sturdy headings and straightforward tables.',
    categories: ['construction'],
    design: design({
      headingFont: 'IBM Plex Sans',
      bodyFont: 'IBM Plex Sans',
      primaryColor: '#9A3412',
      secondaryColor: '#431407',
      backgroundColor: '#FFFFFF',
      coverLayout: 'band',
      headingSize: 26,
      tableAppearance: 'striped',
    }),
  },
  {
    id: 'modern',
    name: 'Modern',
    useCase: 'Contemporary service businesses',
    description: 'Clean grids, indigo accents, and modular section blocks.',
    categories: ['agency', 'freelance', 'corporate'],
    design: design({
      headingFont: 'Manrope',
      bodyFont: 'Manrope',
      primaryColor: '#4F46E5',
      secondaryColor: '#312E81',
      backgroundColor: '#FFFFFF',
      coverLayout: 'split',
      headingSize: 28,
      tableAppearance: 'lined',
    }),
  },
  {
    id: 'editorial',
    name: 'Editorial',
    useCase: 'Brand, photo, and luxury services',
    description: 'Magazine-inspired cover, serif headlines, and wide captions.',
    categories: ['creative', 'agency'],
    design: design({
      headingFont: 'Fraunces',
      bodyFont: 'Source Serif 4',
      primaryColor: '#3F3F46',
      secondaryColor: '#18181B',
      backgroundColor: '#FAF7F2',
      coverLayout: 'editorial',
      headingSize: 34,
      marginMm: 20,
      tableAppearance: 'minimal',
    }),
  },
]

export function templateById(id: TemplateId): TemplateDefinition {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]
}

export function isTemplateId(value: string): value is TemplateId {
  return TEMPLATES.some((template) => template.id === value)
}
