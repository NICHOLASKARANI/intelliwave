export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Customer Complaint', description: 'Customer-facing complaint with SLA',
    category: { name: 'Customer Complaint', code: 'COMPLAINT', kind: 'COMPLAINT', defaultPriority: 'NORMAL', defaultSlaHours: 24 } },
  { name: 'Operational Incident', description: 'Internal incident requiring triage',
    category: { name: 'Operational Incident', code: 'INCIDENT', kind: 'INCIDENT', defaultPriority: 'HIGH', defaultSlaHours: 8 } },
  { name: 'Service Request', description: 'New request routed to a team',
    category: { name: 'Service Request', code: 'REQUEST', kind: 'REQUEST', defaultPriority: 'NORMAL', defaultSlaHours: 72 } },
  { name: 'Question / Enquiry', description: 'Customer or staff question',
    category: { name: 'Enquiry', code: 'QUESTION', kind: 'QUESTION', defaultPriority: 'LOW', defaultSlaHours: 120 } },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}