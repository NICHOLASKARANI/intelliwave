export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [open, urgent, resolvedThisMonth, slaBreached, avgResolutionHours, byModule] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "IssueTicket" WHERE "organizationId"=$1 AND status NOT IN ('RESOLVED','CLOSED','CANCELLED')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "IssueTicket" WHERE "organizationId"=$1 AND priority='URGENT' AND status NOT IN ('RESOLVED','CLOSED','CANCELLED')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "IssueTicket" WHERE "organizationId"=$1 AND status IN ('RESOLVED','CLOSED') AND COALESCE("resolvedAt","closedAt") >= date_trunc('month', NOW())`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "IssueSla" WHERE "organizationId"=$1 AND "dueAt" < NOW() AND "breachedAt" IS NULL`, [org]),
      pool.query(`SELECT COALESCE(AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt"))/3600),0)::float AS hours FROM "IssueTicket" WHERE "organizationId"=$1 AND "resolvedAt" IS NOT NULL`, [org]),
      pool.query(`SELECT "moduleSource", COUNT(*)::int AS total FROM "IssueTicket" WHERE "organizationId"=$1 AND status NOT IN ('RESOLVED','CLOSED','CANCELLED') AND "moduleSource" IS NOT NULL GROUP BY "moduleSource" ORDER BY total DESC LIMIT 10`, [org]),
    ])
    return NextResponse.json({
      openTickets: open.rows[0].total,
      urgentTickets: urgent.rows[0].total,
      resolvedThisMonth: resolvedThisMonth.rows[0].total,
      slaBreached: slaBreached.rows[0].total,
      avgResolutionHours: Math.round(Number(avgResolutionHours.rows[0].hours) * 10) / 10,
      byModuleSource: byModule.rows,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}