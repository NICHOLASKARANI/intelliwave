export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'
const TEMPLATES = [
  { code: 'PROP_RATE', name: 'Property Rates', rateType: 'PROPERTY', basis: 'PERCENTAGE', amountKes: 0, percentageBps: 150, description: '1.5% of property value — annual rates' },
  { code: 'BUS_PERMIT', name: 'Business Permits', rateType: 'PERMIT', basis: 'FIXED', amountKes: 5000, description: 'Flat KES 5,000 business permit' },
  { code: 'MARKET_FEE', name: 'Market Fees', rateType: 'MARKET_FEE', basis: 'PER_UNIT', amountKes: 100, description: 'KES 100 per market day per vendor' },
  { code: 'PARKING_FEE', name: 'Parking Fees', rateType: 'OTHER', basis: 'PER_UNIT', amountKes: 200, description: 'KES 200 daily parking' },
]
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}