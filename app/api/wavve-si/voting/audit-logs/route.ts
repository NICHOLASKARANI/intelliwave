export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const electionId = sp.get('electionId')
    const action = sp.get('action')
    const where = ['a."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (electionId) { params.push(electionId); where.push(`a."electionId" = $${params.length}`) }
    if (action) { params.push(action); where.push(`a.action = $${params.length}`) }
    const r = await pool.query(
      `SELECT a.*, e.name AS "electionName", e.code AS "electionCode"
       FROM "VoteAuditLog" a LEFT JOIN "VoteElection" e ON e.id=a."electionId"
       WHERE ${where.join(' AND ')} ORDER BY a."createdAt" DESC LIMIT 500`, params)
    return NextResponse.json({ auditLogs: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}