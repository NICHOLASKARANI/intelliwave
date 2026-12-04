export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'
const TEMPLATES = [
  { standType: 'INDIGENOUS', label: 'Indigenous Forest', description: 'Native species — conservation + selective harvest' },
  { standType: 'PLANTATION', label: 'Plantation', description: 'Commercial plantations — clear-fell cycles' },
  { standType: 'BAMBOO', label: 'Bamboo', description: 'Bamboo stands — fast rotation harvest' },
  { standType: 'MANGROVE', label: 'Mangrove', description: 'Coastal mangrove — regulated harvesting' },
]
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}