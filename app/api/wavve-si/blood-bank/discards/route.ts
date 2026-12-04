export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(
    `SELECT d.*, u."unitNo", u."bloodType" FROM "BloodDiscard" d LEFT JOIN "BloodUnit" u ON u.id=d."unitId"
     WHERE d."organizationId"=$1 ORDER BY d."discardedAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ discards: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { unitId, reason, notes } = b || {}
    if (!unitId || !reason) return NextResponse.json({ error: 'unitId and reason required' }, { status: 400 })
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const seq = String(Date.now()).slice(-6)
      const discardNo = `DSC-${new Date().getFullYear()}-${seq}`
      const id = require('crypto').randomUUID()
      await client.query(
        `INSERT INTO "BloodDiscard" (id,"organizationId","unitId","discardNo",reason,notes,"discardedBy","discardedAt","createdAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(),NOW())`,
        [id, s.organizationId, unitId, discardNo, reason, notes || null, s.userId])
      await client.query(`UPDATE "BloodUnit" SET status='DISCARDED', "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2`, [unitId, s.organizationId])
      await client.query('COMMIT')
      return NextResponse.json({ discardNo }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}