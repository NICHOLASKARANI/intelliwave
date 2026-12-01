export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Hair Salon', description: 'Classic hair salon — cuts, color, styling',
    services: [
      { name: 'Haircut', category: 'HAIR', durationMinutes: 45, priceKes: 1500 },
      { name: 'Color', category: 'HAIR', durationMinutes: 90, priceKes: 4000 },
      { name: 'Blow Dry', category: 'HAIR', durationMinutes: 30, priceKes: 1000 },
    ],
    staffRoles: ['STYLIST','STYLIST','RECEPTIONIST'] },
  { name: 'Spa & Massage', description: 'Relaxation spa — massages, facials, body treatments',
    services: [
      { name: 'Swedish Massage', category: 'MASSAGE', durationMinutes: 60, priceKes: 3500 },
      { name: 'Deep Tissue', category: 'MASSAGE', durationMinutes: 60, priceKes: 4500 },
      { name: 'Facial', category: 'FACIAL', durationMinutes: 45, priceKes: 2800 },
    ],
    staffRoles: ['THERAPIST','THERAPIST','RECEPTIONIST'] },
  { name: 'Nail Bar', description: 'Manicures, pedicures, nail art',
    services: [
      { name: 'Manicure', category: 'NAILS', durationMinutes: 30, priceKes: 1200 },
      { name: 'Pedicure', category: 'NAILS', durationMinutes: 45, priceKes: 1800 },
      { name: 'Gel Polish', category: 'NAILS', durationMinutes: 45, priceKes: 2000 },
    ],
    staffRoles: ['NAIL_TECH','NAIL_TECH'] },
  { name: 'Full Beauty Studio', description: 'Hair + Nails + Spa — full-service beauty',
    services: [
      { name: 'Haircut', category: 'HAIR', durationMinutes: 45, priceKes: 1500 },
      { name: 'Manicure', category: 'NAILS', durationMinutes: 30, priceKes: 1200 },
      { name: 'Facial', category: 'FACIAL', durationMinutes: 45, priceKes: 2800 },
      { name: 'Massage', category: 'MASSAGE', durationMinutes: 60, priceKes: 3500 },
    ],
    staffRoles: ['STYLIST','NAIL_TECH','THERAPIST','MANAGER','RECEPTIONIST'] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}