export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { code: 'META_LEADGEN', name: 'Meta Lead Gen', objective: 'LEADS', channel: 'FACEBOOK', budgetKes: 50000,
    description: 'Facebook/Instagram lead form campaign, KES 50k budget',
    creatives: [{ name: 'Lead Form Creative', creativeType: 'IMAGE' }, { name: 'Story Ad', creativeType: 'VIDEO' }],
    placements: [{ channel: 'FACEBOOK', placementName: 'Feed' }, { channel: 'INSTAGRAM', placementName: 'Story' }] },
  { code: 'GOOGLE_SEARCH', name: 'Google Search', objective: 'TRAFFIC', channel: 'GOOGLE', budgetKes: 75000,
    description: 'Search campaign targeting high-intent keywords, KES 75k',
    creatives: [{ name: 'Search Ad', creativeType: 'TEXT' }], placements: [{ channel: 'GOOGLE', placementName: 'Search' }] },
  { code: 'RADIO_SPOT', name: 'Radio Spot', objective: 'AWARENESS', channel: 'RADIO', budgetKes: 120000,
    description: '30-second drive-time radio spot, KES 120k',
    creatives: [{ name: '30s Spot', creativeType: 'AUDIO' }], placements: [{ channel: 'RADIO', placementName: 'Drive-time 7-9am' }] },
  { code: 'BILLBOARD', name: 'Billboard Awareness', objective: 'AWARENESS', channel: 'BILLBOARD', budgetKes: 250000,
    description: 'Highway billboard, KES 250k/month',
    creatives: [{ name: 'Billboard Creative', creativeType: 'IMAGE' }], placements: [{ channel: 'BILLBOARD', placementName: 'Highway' }] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}