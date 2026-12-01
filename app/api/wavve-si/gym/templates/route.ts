export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Boutique Studio', description: 'Small-group classes, personal training focus',
    plans: [
      { name: 'Unlimited Monthly', kind: 'MONTHLY', durationDays: 30, priceKes: 8000, classCredits: 0 },
      { name: '10-Class Pack', kind: 'CLASS_PACK', durationDays: 90, priceKes: 5000, classCredits: 10 },
      { name: 'Day Pass', kind: 'DAY_PASS', durationDays: 1, priceKes: 800, classCredits: 1 },
    ],
    classTypes: ['HIIT','PILATES','YOGA','STRENGTH'] },
  { name: '24/7 Gym', description: 'Anytime access gym with standard equipment',
    plans: [
      { name: 'Monthly Access', kind: 'MONTHLY', durationDays: 30, priceKes: 4500, classCredits: 0 },
      { name: 'Annual Saver', kind: 'ANNUAL', durationDays: 365, priceKes: 45000, classCredits: 0 },
      { name: 'Day Pass', kind: 'DAY_PASS', durationDays: 1, priceKes: 500, classCredits: 0 },
    ],
    classTypes: ['CARDIO','STRENGTH','GENERAL'] },
  { name: 'Yoga & Pilates', description: 'Mind-body studio with membership credits',
    plans: [
      { name: 'Unlimited Yoga', kind: 'MONTHLY', durationDays: 30, priceKes: 6500, classCredits: 0 },
      { name: '8-Class Pack', kind: 'CLASS_PACK', durationDays: 60, priceKes: 4800, classCredits: 8 },
    ],
    classTypes: ['YOGA','PILATES'] },
  { name: 'CrossFit Box', description: 'CrossFit-style box with class-only access',
    plans: [
      { name: 'Unlimited CrossFit', kind: 'MONTHLY', durationDays: 30, priceKes: 7500, classCredits: 0 },
      { name: '12-Class Pack', kind: 'CLASS_PACK', durationDays: 60, priceKes: 7000, classCredits: 12 },
    ],
    classTypes: ['CROSSFIT','HIIT','STRENGTH'] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}