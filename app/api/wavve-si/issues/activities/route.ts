export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const action = req.nextUrl.searchParams.get('action')
    const where = ['a."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (action) { params.push(action); where.push(`a.action = $${params.length}`) }
    const r = await pool.query(
      `SELECT a.*, t."ticketNumber", t.subject
       FROM "IssueActivity" a INNER JOIN "IssueTicket" t ON t.id=a."ticketId"
       WHERE ${where.join(' AND ')}
       ORDER BY a."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ activities: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}