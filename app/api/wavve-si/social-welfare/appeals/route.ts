export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(`SELECT * FROM "WelfareAppeal" WHERE "organizationId"=$1 ORDER BY "createdAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ appeals: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { applicationId, disbursementId, appellantName, appellantPhone, reason } = b || {}
    if (!appellantName || !reason) return NextResponse.json({ error: 'appellantName and reason required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const appealNo = `APL-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "WelfareAppeal" (id,"organizationId","applicationId","disbursementId","appealNo","appellantName","appellantPhone",reason,status,"createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING',NOW()) RETURNING *`,
      [id, s.organizationId, applicationId || null, disbursementId || null, appealNo, appellantName, appellantPhone || null, reason])
    return NextResponse.json({ appeal: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, resolution } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status = $3`]; const vals: any[] = [id, s.organizationId, status]
    if (resolution) { vals.push(resolution); sets.push(`resolution = $${vals.length}`) }
    if (status === 'UPHELD' || status === 'DISMISSED') { sets.push(`"resolvedAt" = NOW()`); sets.push(`"resolvedBy" = $${vals.push(s.userId)}`) }
    const r = await pool.query(`UPDATE "WelfareAppeal" SET ${sets.join(', ')} WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ appeal: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}