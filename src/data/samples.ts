import type { Proposal, TemplateId } from '../types/proposal'
import { createId } from '../lib/ids'
import { toMinor } from '../lib/money'
import { bullets, docFromParagraphs, numbered } from '../lib/richtext'
import { createBlankProposal } from './defaults'

export interface SampleDefinition {
  id: string
  title: string
  client: string
  valueLabel: string
  templateId: TemplateId
  summary: string
  build: () => Proposal
}

function section(proposal: Proposal, type: Proposal['sections'][number]['type']) {
  const found = proposal.sections.find((item) => item.type === type)
  if (!found) throw new Error(`Missing section ${type}`)
  return found
}

function applyCommon(
  proposal: Proposal,
  data: {
    title: string
    templateId: TemplateId
    subtitle: string
    sender: Proposal['sender']
    client: Proposal['client']
    summary: string[]
    objectives: string[]
    solution: string[]
    scope: string[]
    about: string[]
    next: string[]
  },
): Proposal {
  proposal.title = data.title
  proposal.templateId = data.templateId
  proposal.coverSubtitle = data.subtitle
  proposal.sender = data.sender
  proposal.client = data.client
  proposal.acceptance.clientName = data.client.contactName
  proposal.acceptance.companyName = data.client.company
  section(proposal, 'summary').content = docFromParagraphs(data.summary)
  section(proposal, 'objectives').content = { blocks: [bullets(data.objectives)] }
  section(proposal, 'solution').content = docFromParagraphs(data.solution)
  section(proposal, 'scope').content = { blocks: [bullets(data.scope)] }
  section(proposal, 'about').content = docFromParagraphs(data.about)
  section(proposal, 'next').content = { blocks: [numbered(data.next)] }
  return proposal
}

function demoProposal(): Proposal {
  const proposal = createBlankProposal({ templateId: 'digital', title: 'Interactive product demo' })
  applyCommon(proposal, {
    title: 'Interactive product demo',
    templateId: 'digital',
    subtitle: 'A guided product story for sales conversations',
    sender: {
      company: 'Northline Studio',
      contactName: 'Amelia Chen',
      jobTitle: 'Founder',
      email: 'hello@northline.example',
      phone: '+1 415 555 0148',
      website: 'https://northline.example',
      address: '418 Market Street, San Francisco, CA',
    },
    client: {
      company: 'Harbor & Pine',
      contactName: 'Jonah Ellis',
      jobTitle: 'VP of Sales',
      email: 'jonah.ellis@harborpine.example',
      phone: '+1 206 555 0194',
      website: 'https://harborpine.example',
      address: '90 Pike Street, Seattle, WA',
    },
    summary: [
      'Harbor & Pine needs a sales demo that shows the product in the buyer’s own workflow, rather than a generic feature tour. This engagement produces an interactive demo the sales team can run live or share as a guided walkthrough.',
      'The work covers product discovery, demo narrative, interface design, custom frontend implementation, a guided walkthrough, quality assurance, and deployment handoff. The fixed investment is $5,000.',
    ],
    objectives: [
      'Give sales a demo that matches the three most common buyer workflows.',
      'Reduce time spent rebuilding one-off demo environments.',
      'Leave the team with a maintainable frontend and a clear update path.',
    ],
    solution: [
      'We will start with product discovery: stakeholder interviews, a review of current demo calls, and a map of the moments that change a buyer’s mind.',
      'From that map we will write the demo narrative, design the interactive screens, and implement a custom frontend the team can host. A guided walkthrough, QA pass, and deployment handoff close the engagement.',
    ],
    scope: [
      'Product discovery workshops and call review',
      'Demo narrative development',
      'Interactive demo design',
      'Custom frontend implementation',
      'Guided product walkthrough',
      'Quality assurance',
      'Deployment and handoff',
    ],
    about: [
      'Northline Studio designs product stories and the interfaces that carry them. The studio works with B2B teams that need a clearer way to show software in motion.',
    ],
    next: [
      'Confirm the three priority workflows.',
      'Approve this proposal and the deposit.',
      'Schedule the discovery workshop.',
    ],
  })
  proposal.pricing.items = [
    item('Product discovery', 'Interviews, call review, and opportunity map', 1, 800),
    item('Demo narrative development', 'Story arc, talk track, and scene list', 1, 700),
    item('Interactive demo design', 'Screen design for the agreed workflows', 1, 1100),
    item('Custom frontend implementation', 'Working demo in a hosted frontend', 1, 1600),
    item('Guided product walkthrough', 'Presenter notes and recorded path', 1, 400),
    item('Quality assurance', 'Cross-browser and content review', 1, 250),
    item('Deployment and handoff', 'Hosting setup and team walkthrough', 1, 150),
  ]
  proposal.deliverables = [
    deliverable('Discovery brief', 'Goals, workflows, and demo constraints.', 'Week 1', '1', '1 round'),
    deliverable('Demo narrative', 'Scene list and talk track for sales.', 'Week 2', '1', '2 rounds'),
    deliverable('Interactive demo', 'Implemented frontend covering the agreed workflows.', 'Week 5', '1', '2 rounds'),
    deliverable('Handoff kit', 'Deployment notes, walkthrough, and update guide.', 'Week 6', '1', '1 round'),
  ]
  proposal.timeline.milestones = [
    milestone('Discovery', 'Interviews and workflow mapping', 'Week 1', 'Discovery brief'),
    milestone('Narrative and design', 'Story and screen design', 'Weeks 2–3', 'Narrative and designs'),
    milestone('Implementation', 'Frontend build and walkthrough', 'Weeks 4–5', 'Working demo'),
    milestone('QA and handoff', 'Testing, deployment, and training', 'Week 6', 'Handoff kit'),
  ]
  proposal.payments.items = [
    pay('Deposit upon approval', 'deposit', 50, 'Upon project approval'),
    pay('Payment upon first draft', 'milestone', 25, 'Upon first draft delivery'),
    pay('Final payment', 'final', 25, 'Upon project completion'),
  ]
  return proposal
}

function websiteProposal(): Proposal {
  const proposal = createBlankProposal({ templateId: 'modern', title: 'Website redesign' })
  applyCommon(proposal, {
    title: 'Website redesign',
    templateId: 'modern',
    subtitle: 'A clearer site for a growing clinic',
    sender: {
      company: 'Fieldnote Studio',
      contactName: 'Priya Raman',
      jobTitle: 'Design Director',
      email: 'studio@fieldnote.example',
      phone: '+1 312 555 0172',
      website: 'https://fieldnote.example',
      address: '210 West Lake Street, Chicago, IL',
    },
    client: {
      company: 'Cedar Lane Dental',
      contactName: 'Marcus Hale',
      jobTitle: 'Practice Manager',
      email: 'marcus.hale@cedarlane.example',
      phone: '+1 312 555 0116',
      website: 'https://cedarlane.example',
      address: '75 Cedar Lane, Evanston, IL',
    },
    summary: [
      'Cedar Lane Dental’s current website makes it difficult for new patients to understand services, insurance, and how to book. This project redesigns the site around those three jobs.',
      'The engagement includes content structure, visual design, responsive implementation, and a launch checklist. The investment is $3,500.',
    ],
    objectives: [
      'Help new patients find services and book an appointment.',
      'Present insurance and new-patient information in plain language.',
      'Give the practice a site the front desk can update.',
    ],
    solution: [
      'We will restructure the site around patient tasks, redesign the key pages, and implement a responsive front end. The practice will receive editing notes and a launch review.',
    ],
    scope: ['Content inventory and sitemap', 'Visual design for core pages', 'Responsive implementation', 'Launch support'],
    about: ['Fieldnote Studio designs websites for local practices and independent businesses.'],
    next: ['Share current site access and brand files.', 'Approve the proposal.', 'Book the kickoff workshop.'],
  })
  proposal.pricing.items = [
    item('Discovery and sitemap', 'Content inventory and page structure', 1, 600),
    item('Visual design', 'Core page designs for desktop and mobile', 1, 1400),
    item('Implementation', 'Responsive build of the approved pages', 1, 1200),
    item('Launch support', 'QA, redirects, and handoff', 1, 300),
  ]
  proposal.deliverables = [
    deliverable('Sitemap', 'Approved page list and content outline.', 'Week 1', '1', '1 round'),
    deliverable('Page designs', 'Desktop and mobile designs for core pages.', 'Week 3', '6 pages', '2 rounds'),
    deliverable('Live website', 'Implemented site ready for launch.', 'Week 6', '1', '1 round'),
  ]
  proposal.timeline.milestones = [
    milestone('Discovery', 'Inventory and sitemap', 'Week 1', 'Sitemap'),
    milestone('Design', 'Core page designs', 'Weeks 2–3', 'Page designs'),
    milestone('Build and launch', 'Implementation and QA', 'Weeks 4–6', 'Live website'),
  ]
  return proposal
}

function brandingProposal(): Proposal {
  const proposal = createBlankProposal({ templateId: 'editorial', title: 'Brand identity system' })
  applyCommon(proposal, {
    title: 'Brand identity system',
    templateId: 'editorial',
    subtitle: 'A visual identity for a neighborhood coffee company',
    sender: {
      company: 'Marrow & Co.',
      contactName: 'Elena Voss',
      jobTitle: 'Creative Director',
      email: 'elena@marrowco.example',
      phone: '+1 503 555 0133',
      website: 'https://marrowco.example',
      address: '88 Division Street, Portland, OR',
    },
    client: {
      company: 'Lumen Roast',
      contactName: 'Sofia Alvarez',
      jobTitle: 'Owner',
      email: 'sofia@lumenroast.example',
      phone: '+1 503 555 0188',
      website: 'https://lumenroast.example',
      address: '14 Alder Street, Portland, OR',
    },
    summary: [
      'Lumen Roast is opening a second location and needs an identity that works on bags, cups, signage, and a simple website header.',
      'This project delivers a wordmark, color and type system, packaging direction, and a short brand guide. The investment is $4,500.',
    ],
    objectives: [
      'Create a mark that reads clearly at small sizes.',
      'Give the team a consistent system for packaging and signage.',
      'Document usage so future materials stay coherent.',
    ],
    solution: [
      'We will explore three identity directions, refine the chosen route, and produce the core applications plus a concise brand guide.',
    ],
    scope: ['Identity research and directions', 'Wordmark and system design', 'Packaging applications', 'Brand guide'],
    about: ['Marrow & Co. is a small identity studio working with food, hospitality, and cultural clients.'],
    next: ['Review the proposal.', 'Share existing packaging photos.', 'Schedule the kickoff.'],
  })
  proposal.pricing.items = [
    item('Identity directions', 'Three initial visual routes', 1, 1500),
    item('System refinement', 'Wordmark, color, and typography', 1, 1600),
    item('Applications', 'Bag, cup, and signage layouts', 1, 900),
    item('Brand guide', 'Usage notes and file package', 1, 500),
  ]
  proposal.deliverables = [
    deliverable('Direction boards', 'Three identity routes for review.', 'Week 2', '3', '1 round'),
    deliverable('Final identity', 'Wordmark and system files.', 'Week 4', '1', '2 rounds'),
    deliverable('Brand guide', 'PDF guide and exported assets.', 'Week 5', '1', '1 round'),
  ]
  proposal.timeline.format = 'table'
  proposal.timeline.milestones = [
    milestone('Research', 'References and constraints', 'Week 1', 'Brief'),
    milestone('Directions', 'Three identity routes', 'Week 2', 'Direction boards'),
    milestone('Refinement', 'Chosen system and applications', 'Weeks 3–4', 'Final identity'),
    milestone('Guide', 'Documentation and files', 'Week 5', 'Brand guide'),
  ]
  return proposal
}

function retainerProposal(): Proposal {
  const proposal = createBlankProposal({ templateId: 'executive', title: 'Marketing consultancy retainer' })
  applyCommon(proposal, {
    title: 'Marketing consultancy retainer',
    templateId: 'executive',
    subtitle: 'Ongoing marketing counsel for a specialist firm',
    sender: {
      company: 'Hale Advisory',
      contactName: 'Rebecca Hale',
      jobTitle: 'Principal',
      email: 'rebecca@haleadvisory.example',
      phone: '+1 617 555 0160',
      website: 'https://haleadvisory.example',
      address: '1 Federal Street, Boston, MA',
    },
    client: {
      company: 'Brightwell Logistics',
      contactName: 'Owen Park',
      jobTitle: 'Managing Director',
      email: 'owen.park@brightwell.example',
      phone: '+1 617 555 0121',
      website: 'https://brightwell.example',
      address: '400 Summer Street, Boston, MA',
    },
    summary: [
      'Brightwell Logistics wants a steady marketing partner rather than a one-off campaign. This retainer provides monthly planning, messaging review, and campaign guidance.',
      'The retainer is $2,000 per month, billed monthly, with a three-month initial term.',
    ],
    objectives: [
      'Establish a monthly marketing rhythm.',
      'Improve the clarity of sales and website messaging.',
      'Review campaign performance and recommend the next action.',
    ],
    solution: [
      'Each month includes a planning session, messaging or campaign review, and a written recommendation. Urgent requests are scheduled within the monthly capacity.',
    ],
    scope: ['Monthly planning session', 'Messaging and campaign review', 'Written recommendations', 'Quarterly priorities memo'],
    about: ['Hale Advisory provides marketing counsel to specialist B2B firms.'],
    next: ['Confirm the start month.', 'Approve the retainer terms.', 'Share current campaign materials.'],
  })
  proposal.pricing.items = [
    {
      ...item('Monthly marketing retainer', 'Planning, review, and recommendations', 1, 2000),
      frequency: 'monthly',
      unitLabel: 'month',
    },
  ]
  proposal.deliverables = [
    deliverable('Monthly plan', 'Priorities and scheduled work for the month.', 'First week', '1 / month', '1 round'),
    deliverable('Recommendations', 'Written notes after each review.', 'Monthly', '1 / month', '1 round'),
  ]
  proposal.timeline.format = 'roadmap'
  proposal.timeline.milestones = [
    milestone('Month 1', 'Baseline messaging and priorities', 'Month 1', 'Plan and recommendations'),
    milestone('Month 2', 'Campaign review and adjustments', 'Month 2', 'Plan and recommendations'),
    milestone('Month 3', 'Quarterly memo and next-term plan', 'Month 3', 'Quarterly memo'),
  ]
  proposal.payments.items = [
    {
      id: createId('pay'),
      label: 'Monthly retainer',
      kind: 'retainer',
      amountType: 'fixed',
      percent: 0,
      amountMinor: toMinor(2000, 'USD'),
      due: 'On the first business day of each month',
      frequency: 'monthly',
    },
  ]
  return proposal
}

function softwareProposal(): Proposal {
  const proposal = createBlankProposal({ templateId: 'enterprise', title: 'Custom operations software' })
  applyCommon(proposal, {
    title: 'Custom operations software',
    templateId: 'enterprise',
    subtitle: 'An internal tool for dispatch and job tracking',
    sender: {
      company: 'Keystone Digital',
      contactName: 'Daniel Okonkwo',
      jobTitle: 'Engagement Lead',
      email: 'daniel@keystone.example',
      phone: '+1 646 555 0155',
      website: 'https://keystone.example',
      address: '120 Broadway, New York, NY',
    },
    client: {
      company: 'Redcedar Field Services',
      contactName: 'Hannah Brooks',
      jobTitle: 'Operations Director',
      email: 'hannah.brooks@redcedar.example',
      phone: '+1 718 555 0109',
      website: 'https://redcedar.example',
      address: '55 Water Street, Brooklyn, NY',
    },
    summary: [
      'Redcedar Field Services currently tracks jobs across spreadsheets and text messages. This project builds a focused internal tool for dispatch, job status, and daily reporting.',
      'The fixed investment is $12,000 and covers discovery, interface design, implementation, testing, and handoff.',
    ],
    objectives: [
      'Give dispatchers one place to assign and track jobs.',
      'Reduce missed status updates from the field.',
      'Produce a daily operations report without manual compilation.',
    ],
    solution: [
      'We will map the current workflow, design the core screens, and implement a web application for dispatch and reporting. The engagement ends with testing, training, and a maintenance handoff.',
    ],
    scope: ['Workflow discovery', 'Interface design', 'Application implementation', 'Testing and training', 'Handoff documentation'],
    about: ['Keystone Digital builds internal software for operations teams.'],
    next: ['Confirm stakeholder availability.', 'Approve the proposal and deposit.', 'Schedule discovery sessions.'],
  })
  proposal.pricing.mode = 'packages'
  proposal.pricing.packages = [
    {
      id: createId('pkg'),
      name: 'Core dispatch',
      description: 'Job board, assignment, and status tracking.',
      features: ['Dispatch board', 'Job status', 'Basic reporting'],
      priceMinor: toMinor(9000, 'USD'),
      recommended: false,
    },
    {
      id: createId('pkg'),
      name: 'Operations suite',
      description: 'Dispatch, field updates, and daily reporting.',
      features: ['Dispatch board', 'Field status updates', 'Daily report', 'Training'],
      priceMinor: toMinor(12000, 'USD'),
      recommended: true,
    },
    {
      id: createId('pkg'),
      name: 'Extended rollout',
      description: 'Operations suite plus a second workflow and extra training.',
      features: ['Everything in Operations suite', 'Second workflow', 'Extended training'],
      priceMinor: toMinor(15500, 'USD'),
      recommended: false,
    },
  ]
  proposal.pricing.selectedPackageId = proposal.pricing.packages[1].id
  proposal.deliverables = [
    deliverable('Workflow specification', 'Agreed jobs, roles, and statuses.', 'Week 2', '1', '1 round'),
    deliverable('Interface designs', 'Core screens for dispatch and reporting.', 'Week 4', '1 set', '2 rounds'),
    deliverable('Working application', 'Implemented tool ready for training.', 'Week 9', '1', '2 rounds'),
  ]
  proposal.timeline.milestones = [
    milestone('Discovery', 'Workflow mapping', 'Weeks 1–2', 'Specification'),
    milestone('Design', 'Core screens', 'Weeks 3–4', 'Interface designs'),
    milestone('Build', 'Implementation and review', 'Weeks 5–8', 'Working application'),
    milestone('Handoff', 'Testing, training, and docs', 'Week 9', 'Handoff pack'),
  ]
  proposal.payments.items = [
    pay('Deposit upon approval', 'deposit', 40, 'Upon project approval'),
    pay('Design approval', 'milestone', 30, 'Upon design approval'),
    pay('Final payment', 'final', 30, 'Upon handoff'),
  ]
  return proposal
}

function renovationProposal(): Proposal {
  const proposal = createBlankProposal({ templateId: 'builder', title: 'Residential renovation' })
  applyCommon(proposal, {
    title: 'Residential renovation',
    templateId: 'builder',
    subtitle: 'Kitchen and main-floor renovation',
    sender: {
      company: 'Oak & Measure Builders',
      contactName: 'Luis Ortega',
      jobTitle: 'Project Lead',
      email: 'luis@oakmeasure.example',
      phone: '+1 512 555 0144',
      website: 'https://oakmeasure.example',
      address: '900 East 6th Street, Austin, TX',
    },
    client: {
      company: 'Ellison Residence',
      contactName: 'Claire Ellison',
      jobTitle: 'Homeowner',
      email: 'claire.ellison@example.com',
      phone: '+1 512 555 0190',
      website: '',
      address: '42 Willow Bend, Austin, TX',
    },
    summary: [
      'This proposal covers a kitchen and main-floor renovation: demolition, cabinetry, surfaces, electrical adjustments, painting, and finish carpentry.',
      'The estimated investment is $15,000 based on the scope below. Allowances are listed separately where selections are still open.',
    ],
    objectives: [
      'Open the kitchen to the main living area.',
      'Replace worn cabinetry, counters, and flooring.',
      'Complete the work with a clear schedule and site protection.',
    ],
    solution: [
      'Oak & Measure will manage demolition, trades, and finish work according to the agreed drawings. Weekly site notes will record progress and decisions.',
    ],
    scope: [
      'Site protection and demolition',
      'Cabinetry installation',
      'Counter and backsplash installation',
      'Electrical adjustments',
      'Flooring, paint, and finish carpentry',
    ],
    about: ['Oak & Measure Builders is a residential renovation crew working on kitchens, baths, and interior remodels.'],
    next: ['Review the scope and allowances.', 'Approve the proposal.', 'Confirm the start window.'],
  })
  proposal.pricing.items = [
    item('Demolition and protection', 'Site protection, demolition, and haul-away', 1, 1800),
    item('Cabinetry', 'Supply and install agreed cabinet run', 1, 5200),
    item('Counters and backsplash', 'Installation labor; materials by allowance', 1, 2100),
    item('Electrical adjustments', 'Lighting and outlet changes in the work area', 1, 1600),
    item('Flooring and paint', 'Main-floor finish work', 1, 2800),
    item('Finish carpentry', 'Trim, hardware, and punch list', 1, 1500),
    {
      ...item('Appliance allowance', 'Optional allowance if appliances are included later', 1, 1200),
      optional: true,
    },
  ]
  proposal.deliverables = [
    deliverable('Site preparation', 'Protected work area and completed demolition.', 'Week 1', '1', 'n/a'),
    deliverable('Rough and install', 'Cabinetry, counters, and electrical adjustments.', 'Weeks 2–4', '1', 'n/a'),
    deliverable('Finish and punch list', 'Flooring, paint, trim, and walkthrough.', 'Weeks 5–6', '1', '1 walkthrough'),
  ]
  proposal.timeline.milestones = [
    milestone('Preparation', 'Protection and demolition', 'Week 1', 'Cleared work area'),
    milestone('Installation', 'Cabinets, counters, electrical', 'Weeks 2–4', 'Installed kitchen'),
    milestone('Finishes', 'Flooring, paint, carpentry', 'Weeks 5–6', 'Completed rooms'),
  ]
  proposal.payments.items = [
    pay('Deposit upon approval', 'deposit', 30, 'Upon proposal approval'),
    pay('Progress payment', 'milestone', 40, 'Upon cabinet installation'),
    pay('Final payment', 'final', 30, 'Upon final walkthrough'),
  ]
  return proposal
}

function item(name: string, description: string, quantity: number, major: number) {
  return {
    id: createId('item'),
    name,
    description,
    quantity,
    unitPriceMinor: toMinor(major, 'USD'),
    discountType: 'none' as const,
    discountValue: 0,
    taxRate: 0,
    frequency: 'one-time' as const,
    optional: false,
    unitLabel: 'item',
  }
}

function deliverable(title: string, description: string, completionDate: string, quantity: string, revisions: string) {
  return {
    id: createId('del'),
    title,
    description,
    completionDate,
    quantity,
    revisions,
    acceptanceCriteria: 'Accepted when the client contact confirms the deliverable meets the description.',
  }
}

function milestone(name: string, description: string, duration: string, deliverables: string) {
  return {
    id: createId('ms'),
    name,
    description,
    startDate: '',
    endDate: '',
    duration,
    deliverables,
  }
}

function pay(label: string, kind: 'deposit' | 'milestone' | 'final', percent: number, due: string) {
  return {
    id: createId('pay'),
    label,
    kind,
    amountType: 'percent' as const,
    percent,
    amountMinor: 0,
    due,
    frequency: 'one-time' as const,
  }
}

export const SAMPLES: SampleDefinition[] = [
  {
    id: 'demo',
    title: 'Interactive product demo',
    client: 'Harbor & Pine',
    valueLabel: '$5,000',
    templateId: 'digital',
    summary: 'B2B SaaS demo covering discovery through handoff.',
    build: demoProposal,
  },
  {
    id: 'website',
    title: 'Website redesign',
    client: 'Cedar Lane Dental',
    valueLabel: '$3,500',
    templateId: 'modern',
    summary: 'Clinic website redesign with a clear booking path.',
    build: websiteProposal,
  },
  {
    id: 'brand',
    title: 'Brand identity system',
    client: 'Lumen Roast',
    valueLabel: '$4,500',
    templateId: 'editorial',
    summary: 'Identity, applications, and a short brand guide.',
    build: brandingProposal,
  },
  {
    id: 'retainer',
    title: 'Marketing consultancy retainer',
    client: 'Brightwell Logistics',
    valueLabel: '$2,000/month',
    templateId: 'executive',
    summary: 'Monthly marketing counsel with a three-month opening term.',
    build: retainerProposal,
  },
  {
    id: 'software',
    title: 'Custom operations software',
    client: 'Redcedar Field Services',
    valueLabel: '$12,000',
    templateId: 'enterprise',
    summary: 'Tiered software proposal for dispatch and reporting.',
    build: softwareProposal,
  },
  {
    id: 'renovation',
    title: 'Residential renovation',
    client: 'Ellison Residence',
    valueLabel: '$15,000',
    templateId: 'builder',
    summary: 'Kitchen and main-floor renovation with an optional allowance.',
    build: renovationProposal,
  },
]

export function sampleById(id: string): SampleDefinition | undefined {
  return SAMPLES.find((sample) => sample.id === id)
}
