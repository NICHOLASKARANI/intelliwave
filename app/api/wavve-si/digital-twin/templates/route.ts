export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'

const TEMPLATES = [
  {
    name: 'Factory Line Twin',
    description: 'Production line with throughput, temperature, vibration, and OEE sensors (KES cost modeling)',
    assetType: 'FACTORY',
    sensors: [
      { name: 'Throughput', sensorType: 'NUMERIC', unit: 'units/hr', alertThreshold: 1000 },
      { name: 'Line Temperature', sensorType: 'NUMERIC', unit: '°C', minValue: 15, maxValue: 45, alertThreshold: 45 },
      { name: 'Vibration', sensorType: 'NUMERIC', unit: 'mm/s', maxValue: 7, alertThreshold: 7 },
      { name: 'OEE %', sensorType: 'NUMERIC', unit: '%', minValue: 60, alertThreshold: 60 },
    ],
  },
  {
    name: 'Building HVAC Twin',
    description: 'Building climate with temp, humidity, CO₂, and KES energy cost tracking',
    assetType: 'BUILDING',
    sensors: [
      { name: 'Temperature', sensorType: 'NUMERIC', unit: '°C', minValue: 18, maxValue: 26, alertThreshold: 26 },
      { name: 'Humidity', sensorType: 'NUMERIC', unit: '%', minValue: 30, maxValue: 70, alertThreshold: 70 },
      { name: 'CO₂', sensorType: 'NUMERIC', unit: 'ppm', maxValue: 1000, alertThreshold: 1000 },
      { name: 'Power (kWh)', sensorType: 'NUMERIC', unit: 'kWh', alertThreshold: 200 },
    ],
  },
  {
    name: 'Fleet Vehicle Twin',
    description: 'Vehicle telemetry with speed, fuel, engine temp, and mileage',
    assetType: 'FLEET',
    sensors: [
      { name: 'Speed', sensorType: 'NUMERIC', unit: 'km/h', maxValue: 110, alertThreshold: 110 },
      { name: 'Fuel Level', sensorType: 'NUMERIC', unit: '%', minValue: 15, alertThreshold: 15 },
      { name: 'Engine Temp', sensorType: 'NUMERIC', unit: '°C', maxValue: 100, alertThreshold: 100 },
      { name: 'Odometer', sensorType: 'NUMERIC', unit: 'km' },
    ],
  },
  {
    name: 'Water Network Twin',
    description: 'Water distribution with flow, pressure, quality, and M-Pesa-ready meter readings',
    assetType: 'WATER',
    sensors: [
      { name: 'Flow Rate', sensorType: 'NUMERIC', unit: 'm³/hr', minValue: 1, alertThreshold: 1 },
      { name: 'Pressure', sensorType: 'NUMERIC', unit: 'bar', minValue: 1.5, maxValue: 6, alertThreshold: 6 },
      { name: 'Water Quality', sensorType: 'NUMERIC', unit: 'NTU', maxValue: 5, alertThreshold: 5 },
      { name: 'Meter Reading (m³)', sensorType: 'NUMERIC', unit: 'm³' },
    ],
  },
]

export async function GET(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}