export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [m, w, a, t, ml] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='ACTIVE')::int AS active, COUNT(*) FILTER (WHERE status='FAULT')::int AS fault, COALESCE(AVG("healthScore"),0)::float AS avg_health FROM "Machine" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='PLANNED')::int AS planned, COUNT(*) FILTER (WHERE status='IN_PROGRESS')::int AS active, COUNT(*) FILTER (WHERE status='COMPLETED')::int AS completed FROM "FactoryWorkOrder" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE acknowledged=FALSE)::int AS pending, COUNT(*) FILTER (WHERE severity='CRITICAL' AND acknowledged=FALSE)::int AS critical FROM "MaintenanceAlert" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "TelemetryReading" WHERE "organizationId"=$1 AND "recordedAt" > NOW() - INTERVAL '24 hours'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "MaintenanceLog" WHERE "organizationId"=$1 AND "performedAt" > NOW() - INTERVAL '30 days'`, [org]),
    ])
    return NextResponse.json({ machines: m.rows[0], workOrders: w.rows[0], alerts: a.rows[0], telemetry24h: t.rows[0].total, maintenance30d: ml.rows[0].total })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}