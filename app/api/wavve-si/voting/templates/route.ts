export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'SACCO Board Election', description: 'Chairperson, Treasurer, Secretary + 3 committee members',
    defaultPositions: [
      { name: 'Chairperson', code: 'CHAIR', seatsAvailable: 1 },
      { name: 'Treasurer', code: 'TREAS', seatsAvailable: 1 },
      { name: 'Secretary', code: 'SEC', seatsAvailable: 1 },
      { name: 'Committee Member', code: 'COMM', seatsAvailable: 3 },
    ]},
  { name: 'AGM Resolutions', description: 'Yes/No votes on AGM resolutions',
    defaultPositions: [
      { name: 'Resolution 1', code: 'RES1', seatsAvailable: 1 },
      { name: 'Resolution 2', code: 'RES2', seatsAvailable: 1 },
    ]},
  { name: 'Student Council', description: 'President, Vice-President, Secretary, Treasurer',
    defaultPositions: [
      { name: 'President', code: 'PRES', seatsAvailable: 1 },
      { name: 'Vice-President', code: 'VP', seatsAvailable: 1 },
      { name: 'Secretary', code: 'SEC', seatsAvailable: 1 },
      { name: 'Treasurer', code: 'TREAS', seatsAvailable: 1 },
    ]},
  { name: 'Committee Election', description: 'General committee positions with multi-seat',
    defaultPositions: [
      { name: 'Chairperson', code: 'CHAIR', seatsAvailable: 1 },
      { name: 'Vice-Chair', code: 'VCH', seatsAvailable: 1 },
      { name: 'Member', code: 'MEM', seatsAvailable: 5 },
    ]},
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}