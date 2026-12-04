export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'
const TEMPLATES = [
  { component: 'WHOLE', label: 'Whole Blood', shelfLifeDays: 35, description: 'Whole blood — 35-day shelf life at 2–6°C' },
  { component: 'PRBC', label: 'Packed Red Cells', shelfLifeDays: 42, description: 'Packed red blood cells — 42-day shelf life' },
  { component: 'PLATELETS', label: 'Platelets', shelfLifeDays: 5, description: 'Platelets — 5-day shelf life at 20–24°C with agitation' },
  { component: 'PLASMA', label: 'Plasma', shelfLifeDays: 365, description: 'Fresh frozen plasma — 365 days at -25°C or below' },
]
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}