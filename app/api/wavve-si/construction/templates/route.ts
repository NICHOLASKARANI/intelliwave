export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Residential Build', description: 'Single-family home — foundations, structure, finishing',
    phases: ['Site Prep','Foundation','Structure','Roofing','Electrical','Plumbing','Finishing','Handover'],
    boqCategories: ['MATERIAL','LABOR','EQUIPMENT'] },
  { name: 'Commercial Building', description: 'Office / retail — commercial-grade with MEP',
    phases: ['Demolition','Foundation','Structure','MEP Rough-in','Facade','Interior','MEP Trim','Handover'],
    boqCategories: ['MATERIAL','LABOR','EQUIPMENT','SUBCONTRACT'] },
  { name: 'Renovation & Fit-out', description: 'Interior renovation — fast-track smaller scope',
    phases: ['Survey','Demolition','MEP Modifications','Finishing','Handover'],
    boqCategories: ['MATERIAL','LABOR','SUBCONTRACT'] },
  { name: 'Infrastructure', description: 'Roads, bridges, water — heavy civil',
    phases: ['Survey','Earthworks','Structural','Utilities','Paving','Handover'],
    boqCategories: ['MATERIAL','LABOR','EQUIPMENT','SUBCONTRACT'] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}