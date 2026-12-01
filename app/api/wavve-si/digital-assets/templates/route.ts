export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Image Gallery', kind: 'GALLERY', description: 'High-res photos with standard licensing',
    sampleAssets: [{ title: 'Hero Shot', mediaType: 'IMAGE' }, { title: 'Lifestyle', mediaType: 'IMAGE' }] },
  { name: 'Video Reel', kind: 'VIDEO_REEL', description: 'Broadcast and social video assets',
    sampleAssets: [{ title: 'Campaign 30s', mediaType: 'VIDEO' }, { title: 'Teaser 15s', mediaType: 'VIDEO' }] },
  { name: 'Brand Assets', kind: 'BRAND', description: 'Logos, fonts, brand guidelines',
    sampleAssets: [{ title: 'Primary Logo', mediaType: 'IMAGE' }, { title: 'Brand PDF', mediaType: 'DOCUMENT' }] },
  { name: 'Document Archive', kind: 'DOCUMENT', description: 'Contracts, briefs, catalogs',
    sampleAssets: [{ title: 'Creative Brief', mediaType: 'DOCUMENT' }] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}