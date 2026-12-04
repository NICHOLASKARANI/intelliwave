export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status'); const urgency = req.nextUrl.searchParams.get('urgency')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status=$${params.length}`) }
  if (urgency) { params.push(urgency); where.push(`urgency=$${params.length}`) }
  const rows = await pool.query(`SELECT * FROM "BloodRequest" WHERE ${where.join(' AND ')} ORDER BY "requestedAt" DESC LIMIT 300`, params)
  return NextResponse.json({ requests: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { patientName, patientId, hospital, ward, requestingDoctor, bloodType, component, unitsRequested, urgency, shaNumber, notes } = b || {}
    if (!patientName || !bloodType) return NextResponse.json({ error: 'patientName and bloodType required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const requestNo = `REQ-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "BloodRequest" (id,"organizationId","requestNo","patientName","patientId",hospital,ward,"requestingDoctor","bloodType",component,"unitsRequested",urgency,status,"shaNumber",notes,"requestedAt","createdBy","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'PENDING',$13,$14,NOW(),$15,NOW()) RETURNING *`,
      [id, s.organizationId, requestNo, patientName, patientId || null, hospital || null, ward || null, requestingDoctor || null, bloodType, component || 'WHOLE', unitsRequested ?? 1, urgency || 'ROUTINE', shaNumber || null, notes || null, s.userId])
    return NextResponse.json({ request: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const r = await pool.query(`UPDATE "BloodRequest" SET status=$3, "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2 RETURNING *`, [id, s.organizationId, status])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ request: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}