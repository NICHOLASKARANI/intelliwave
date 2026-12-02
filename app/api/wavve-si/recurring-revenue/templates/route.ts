export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { code: 'SAAS_STARTER', name: 'SaaS Starter', billingModel: 'FLAT', interval: 'MONTHLY', basePriceKes: 2500, trialDays: 14, description: 'Single seat, monthly billing (KES 2,500)', tiers: [] },
  { code: 'SAAS_GROWTH', name: 'SaaS Growth', billingModel: 'FLAT', interval: 'MONTHLY', basePriceKes: 7500, trialDays: 14, description: 'Team plan (KES 7,500/month)', tiers: [] },
  { code: 'SAAS_ENTERPRISE', name: 'SaaS Enterprise', billingModel: 'TIERED', interval: 'MONTHLY', basePriceKes: 25000, trialDays: 30, description: 'Tiered enterprise pricing',
    tiers: [{ fromUnit: 0, toUnit: 100, unitPriceKes: 0, flatFeeKes: 25000 }, { fromUnit: 100, toUnit: 1000, unitPriceKes: 15 }, { fromUnit: 1000, toUnit: null, unitPriceKes: 8 }] },
  { code: 'USAGE_BASED', name: 'Usage-Based', billingModel: 'USAGE', interval: 'MONTHLY', basePriceKes: 0, trialDays: 0, description: 'Pay per API call (KES 0.50/call)',
    tiers: [{ fromUnit: 0, toUnit: null, unitPriceKes: 0.5 }] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}