export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Litigation Matter', description: 'Civil/commercial litigation with standard tasks',
    matterType: 'LITIGATION', feeStructure: 'HOURLY',
    defaultTasks: ['Draft plaint','File in court','Serve opposing party','Prepare witness statements','Pre-trial brief','Hearing attendance'] },
  { name: 'Corporate Matter', description: 'Company formation, contracts, compliance',
    matterType: 'CORPORATE', feeStructure: 'FLAT',
    defaultTasks: ['Draft incorporation docs','File with registrar','Draft shareholder agreement','Compliance check'] },
  { name: 'Conveyancing Matter', description: 'Property transfer and title work',
    matterType: 'CONVEYANCING', feeStructure: 'FLAT',
    defaultTasks: ['Title search','Draft sale agreement','Stamp duty assessment','Registration','Handover'] },
  { name: 'Employment Matter', description: 'Employment disputes and contracts',
    matterType: 'EMPLOYMENT', feeStructure: 'HOURLY',
    defaultTasks: ['Review employment contract','Draft demand letter','File at labour court','Prepare submissions'] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}