export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  { name: 'Assembly Line', description: 'Sequential assembly stations with handoff telemetry', machinePresets: [{ name: 'Station A — Prep', type: 'CONVEYOR' },{ name: 'Station B — Assemble', type: 'ROBOT' },{ name: 'Station C — QC', type: 'GENERAL' },{ name: 'Station D — Pack', type: 'PACKAGING' }], alertThresholds: [{ metric: 'temperature', warning: 60, critical: 80, unit: '°C' },{ metric: 'vibration', warning: 4.5, critical: 7.0, unit: 'mm/s' }] },
  { name: 'CNC Shop', description: 'Precision machining with tool-wear prediction', machinePresets: [{ name: 'CNC Mill 1', type: 'CNC' },{ name: 'CNC Mill 2', type: 'CNC' },{ name: 'CNC Lathe', type: 'CNC' }], alertThresholds: [{ metric: 'spindle_load', warning: 80, critical: 95, unit: '%' },{ metric: 'coolant_temp', warning: 35, critical: 45, unit: '°C' }] },
  { name: 'Packaging Line', description: 'High-speed fill-and-seal with throughput targets', machinePresets: [{ name: 'Filler', type: 'GENERAL' },{ name: 'Capper', type: 'GENERAL' },{ name: 'Labeler', type: 'GENERAL' },{ name: 'Shrink Wrap', type: 'OVEN' }], alertThresholds: [{ metric: 'output_rate', warning: 800, critical: 500, unit: 'units/hr' },{ metric: 'reject_rate', warning: 3, critical: 6, unit: '%' }] },
  { name: 'Continuous Process', description: '24/7 chemical/refinery process with drift detection', machinePresets: [{ name: 'Reactor 1', type: 'OVEN' },{ name: 'Heat Exchanger', type: 'GENERAL' },{ name: 'Compressor', type: 'COMPRESSOR' }], alertThresholds: [{ metric: 'pressure', warning: 8, critical: 10, unit: 'bar' },{ metric: 'temp_drift', warning: 2, critical: 5, unit: '°C/hr' }] },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}