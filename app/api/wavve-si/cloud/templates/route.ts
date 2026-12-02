export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'
const TEMPLATES = [
  { code: 'AWS_EC2', name: 'AWS EC2', provider: 'AWS', instanceType: 't3.medium', cpuCores: 2, memoryGb: 4, diskGb: 50, costKesMonth: 4500, description: 'AWS t3.medium EC2 instance' },
  { code: 'GCP_COMPUTE', name: 'GCP Compute', provider: 'GCP', instanceType: 'e2-medium', cpuCores: 2, memoryGb: 4, diskGb: 50, costKesMonth: 4200, description: 'GCP e2-medium compute engine' },
  { code: 'AZURE_VM', name: 'Azure VM', provider: 'AZURE', instanceType: 'Standard_B2s', cpuCores: 2, memoryGb: 4, diskGb: 50, costKesMonth: 4700, description: 'Azure Standard_B2s VM' },
  { code: 'ONPREM_RACK', name: 'On-Prem Rack', provider: 'ON_PREM', instanceType: 'Dell R750', cpuCores: 16, memoryGb: 64, diskGb: 960, costKesMonth: null, description: 'On-prem 1U rack server' },
]
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}