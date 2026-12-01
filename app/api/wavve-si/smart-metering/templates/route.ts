export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  {
    name: 'Smart Electricity Meter', deviceType: 'METER', protocol: 'HTTP',
    description: 'Grid electricity meter with kWh, voltage, current (KES cost + M-Pesa payment-ready)',
    metrics: ['kwh','voltage','current'], tariffKesPerKwh: 22.5,
  },
  {
    name: 'Water Flow Meter', deviceType: 'METER', protocol: 'HTTP',
    description: 'Water consumption meter with m³ flow, pressure, and quality',
    metrics: ['m3','pressure','quality_ntu'], tariffKesPerKwh: 55,
  },
  {
    name: 'Cold-Chain Sensor', deviceType: 'SENSOR', protocol: 'LORAWAN',
    description: 'Temperature + humidity for pharma and food cold chains',
    metrics: ['temperature','humidity'],
  },
  {
    name: 'Solar Inverter', deviceType: 'GATEWAY', protocol: 'MQTT',
    description: 'Solar generation with PV output, battery SOC, load (KES feed-in)',
    metrics: ['pv_kw','battery_soc','load_kw'], tariffKesPerKwh: 8,
  },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}