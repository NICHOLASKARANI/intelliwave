export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const mode = req.nextUrl.searchParams.get('mode') || 'breached'  // breached | at_risk | active
    const where = ['s."organizationId" = $1', `t.status NOT IN ('RESOLVED','CLOSED','CANCELLED')`]
    const params: any[] = [s.organizationId]
    if (mode === 'breached') where.push(`s."dueAt" < NOW()`)
    else if (mode === 'at_risk') where.push(`s."dueAt" < NOW() + INTERVAL '12 hours' AND s."dueAt" >= NOW()`)
    const r = await pool.query(
      `SELECT s.*, t."ticketNumber", t.subject, t.priority, t.status AS "ticketStatus", t."assigneeName"
       FROM "IssueSla" s INNER JOIN "IssueTicket" t ON t.id=s."ticketId"
       WHERE ${where.join(' AND ')}
       ORDER BY s."dueAt" ASC LIMIT 300`, params)
    return NextResponse.json({ sla: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}