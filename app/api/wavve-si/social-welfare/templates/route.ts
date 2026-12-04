export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'
const TEMPLATES = [
  { code: 'CASH_TRANSFER', name: 'Cash Transfer', programType: 'CASH', benefitKes: 2000, frequency: 'MONTHLY', description: 'KES 2,000 monthly cash transfer' },
  { code: 'FOOD_SUPPORT', name: 'Food Support', programType: 'FOOD', benefitKes: 3000, frequency: 'MONTHLY', description: 'KES 3,000 monthly food basket' },
  { code: 'EDU_BURSARY', name: 'Education Bursary', programType: 'EDUCATION', benefitKes: 15000, frequency: 'ANNUAL', description: 'KES 15,000 annual school bursary' },
  { code: 'HEALTH_ASSIST', name: 'Health Assistance', programType: 'HEALTH', benefitKes: 10000, frequency: 'ONE_OFF', description: 'KES 10,000 one-off medical support' },
]
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}