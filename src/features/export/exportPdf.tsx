import { pdf } from '@react-pdf/renderer'
import type { Proposal } from '../../types/proposal'
import { getAsset } from '../../lib/db'
import { blobToDataUrl } from '../../lib/images'
import { downloadBlob } from '../../lib/download'
import { proposalFilename } from '../../lib/filename'
import { ProposalPdf } from './ProposalPdf'
import { registerPdfFonts } from './registerFonts'

async function collectImages(proposal: Proposal): Promise<Record<string, string>> {
  const ids = new Set<string>()
  if (proposal.design.logoAssetId) ids.add(proposal.design.logoAssetId)
  if (proposal.design.coverImageAssetId) ids.add(proposal.design.coverImageAssetId)
  for (const section of proposal.sections) {
    for (const block of section.content.blocks) {
      if (block.type === 'image') ids.add(block.assetId)
    }
  }
  const images: Record<string, string> = {}
  for (const id of ids) {
    const asset = await getAsset(id)
    if (!asset) continue
    if (asset.mime === 'image/svg+xml') continue
    images[id] = await blobToDataUrl(asset.blob)
  }
  return images
}

export async function buildProposalPdf(proposal: Proposal): Promise<Blob> {
  registerPdfFonts()
  const images = await collectImages(proposal)
  const blob = await pdf(<ProposalPdf proposal={proposal} images={images} />).toBlob()
  return blob
}

export async function downloadProposalPdf(proposal: Proposal): Promise<string> {
  const blob = await buildProposalPdf(proposal)
  const filename = proposalFilename(proposal.client.company, proposal.title)
  downloadBlob(blob, filename)
  return filename
}
