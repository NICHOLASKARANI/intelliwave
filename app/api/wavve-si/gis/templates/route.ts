export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { code: 'KE_COUNTIES', name: 'Kenya Counties', geometryType: 'POLYGON', layerType: 'ADMIN',
    description: 'All 47 Kenyan counties — administrative boundary layer' },
  { code: 'NAIROBI_WARDS', name: 'Nairobi Wards', geometryType: 'POLYGON', layerType: 'ADMIN',
    description: 'Nairobi ward boundaries — tagged by constituency' },
  { code: 'LAND_PARCELS', name: 'Land Parcels', geometryType: 'POLYGON', layerType: 'LAND',
    description: 'Land registry parcels — ready for #81 Land Registry integration' },
  { code: 'DELIVERY_ZONES', name: 'Delivery Zones', geometryType: 'POLYGON', layerType: 'DELIVERY',
    description: 'Delivery routing zones — tagged by county + cost zone' },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}