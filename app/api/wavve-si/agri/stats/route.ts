export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [farms, fields, activePlantings, upcomingHarvests, livestockCount, monthSales, monthInputs, stockValue] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "AgriFarm" WHERE "organizationId"=$1 AND status='ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "AgriField" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "AgriPlanting" WHERE "organizationId"=$1 AND status IN ('PLANNED','GROWING')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "AgriPlanting" WHERE "organizationId"=$1 AND status='GROWING' AND "expectedHarvestAt" IS NOT NULL AND "expectedHarvestAt" <= NOW() + INTERVAL '14 days'`, [org]),
      pool.query(`SELECT COALESCE(SUM(count),0)::int AS total FROM "AgriLivestock" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COALESCE(SUM("totalKes"),0)::float AS total FROM "AgriSale" WHERE "organizationId"=$1 AND "soldAt" >= date_trunc('month', NOW())`, [org]),
      pool.query(`SELECT COALESCE(SUM("totalKes"),0)::float AS total FROM "AgriInput" WHERE "organizationId"=$1 AND "purchasedAt" >= date_trunc('month', NOW())`, [org]),
      pool.query(`SELECT COALESCE(SUM("revenueKes"),0)::float AS total FROM "AgriHarvest" WHERE "organizationId"=$1`, [org]),
    ])
    return NextResponse.json({
      activeFarms: farms.rows[0].total,
      totalFields: fields.rows[0].total,
      activePlantings: activePlantings.rows[0].total,
      upcomingHarvests: upcomingHarvests.rows[0].total,
      livestockCount: livestockCount.rows[0].total,
      monthSalesKes: monthSales.rows[0].total,
      monthInputsKes: monthInputs.rows[0].total,
      harvestRevenueTotalKes: stockValue.rows[0].total,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}