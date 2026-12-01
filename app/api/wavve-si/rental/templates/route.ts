export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'City Car Rental', description: 'Sedans & compact SUVs for urban rentals',
    vehiclePresets: [
      { make: 'Toyota', model: 'Corolla', category: 'SEDAN', seats: 5, dailyRateKes: 4500 },
      { make: 'Nissan', model: 'Note', category: 'SEDAN', seats: 5, dailyRateKes: 4000 },
      { make: 'Toyota', model: 'RAV4', category: 'SUV', seats: 5, dailyRateKes: 8000 },
    ]},
  { name: 'Safari Tours', description: '4x4 vehicles for safari trips',
    vehiclePresets: [
      { make: 'Toyota', model: 'Land Cruiser', category: 'SUV', seats: 7, dailyRateKes: 18000 },
      { make: 'Land Rover', model: 'Defender', category: 'SUV', seats: 5, dailyRateKes: 16000 },
      { make: 'Toyota', model: 'Hilux', category: 'PICKUP', seats: 5, dailyRateKes: 12000 },
    ]},
  { name: 'Luxury Fleet', description: 'Premium vehicles with chauffeur option',
    vehiclePresets: [
      { make: 'Mercedes', model: 'S-Class', category: 'LUXURY', seats: 4, dailyRateKes: 35000 },
      { make: 'BMW', model: '7 Series', category: 'LUXURY', seats: 4, dailyRateKes: 32000 },
      { make: 'Audi', model: 'A8', category: 'LUXURY', seats: 4, dailyRateKes: 30000 },
    ]},
  { name: 'Van & Shuttle', description: 'Group transport, airport shuttle',
    vehiclePresets: [
      { make: 'Toyota', model: 'Hiace', category: 'VAN', seats: 14, dailyRateKes: 10000 },
      { make: 'Nissan', model: 'Urvan', category: 'VAN', seats: 14, dailyRateKes: 9000 },
    ]},
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}