export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Maize Farm', description: 'Cereal crop with standard inputs',
    defaultCrop: { name: 'Maize', code: 'MAIZE', category: 'CEREAL', growthDays: 120, unit: 'kg' },
    defaultInputs: [
      { type: 'SEED', itemName: 'Hybrid Maize Seed', unit: 'kg', unitCostKes: 800 },
      { type: 'FERTILIZER', itemName: 'DAP Fertilizer', unit: 'kg', unitCostKes: 100 },
    ]},
  { name: 'Coffee Farm', description: 'Cash crop with multi-year cycle',
    defaultCrop: { name: 'Coffee', code: 'COFFEE', category: 'CASH_CROP', growthDays: 365, unit: 'kg' },
    defaultInputs: [
      { type: 'FERTILIZER', itemName: 'Coffee Fertilizer', unit: 'kg', unitCostKes: 120 },
    ]},
  { name: 'Dairy Cattle', description: 'Livestock with feed and milk production',
    defaultLivestock: { species: 'CATTLE', breed: 'Friesian', count: 10 },
    defaultInputs: [
      { type: 'FEED', itemName: 'Dairy Feed', unit: 'kg', unitCostKes: 45 },
    ]},
  { name: 'Vegetable Garden', description: 'High-value short-cycle vegetables',
    defaultCrop: { name: 'Tomato', code: 'TOMATO', category: 'VEGETABLE', growthDays: 90, unit: 'kg' },
    defaultInputs: [
      { type: 'SEED', itemName: 'Tomato Seeds', unit: 'g', unitCostKes: 500 },
      { type: 'PESTICIDE', itemName: 'Fungicide', unit: 'L', unitCostKes: 800 },
    ]},
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}