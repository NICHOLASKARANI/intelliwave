export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(`SELECT * FROM "WelfareAudit" WHERE "organizationId"=$1 ORDER BY "createdAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ audits: r.rows })
}