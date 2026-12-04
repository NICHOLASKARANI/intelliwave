export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(
    `SELECT i.*, u."unitNo", u."bloodType", u.component, u."volumeMl" FROM "BloodIssue" i
     LEFT JOIN "BloodUnit" u ON u.id=i."unitId"
     WHERE i."organizationId"=$1 ORDER BY i."issuedAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ issues: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { requestId, unitId, issuedTo, costKes, paymentRef, notes } = b || {}
    if (!unitId) return NextResponse.json({ error: 'unitId required' }, { status: 400 })
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const seq = String(Date.now()).slice(-6)
      const issueNo = `ISS-${new Date().getFullYear()}-${seq}`
      const id = require('crypto').randomUUID()
      await client.query(
        `INSERT INTO "BloodIssue" (id,"organizationId","requestId","unitId","issueNo","issuedTo",status,"costKes","paymentRef",notes,"issuedBy","issuedAt","createdAt")
         VALUES ($1,$2,$3,$4,$5,$6,'ISSUED',$7,$8,$9,$10,NOW(),NOW())`,
        [id, s.organizationId, requestId || null, unitId, issueNo, issuedTo || null, costKes ?? null, paymentRef || null, notes || null, s.userId])
      await client.query(`UPDATE "BloodUnit" SET status='ISSUED', "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2`, [unitId, s.organizationId])
      if (requestId) {
        await client.query(`UPDATE "BloodRequest" SET status='FULFILLED', "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2`, [requestId, s.organizationId])
      }
      await client.query('COMMIT')
      return NextResponse.json({ issueNo }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}