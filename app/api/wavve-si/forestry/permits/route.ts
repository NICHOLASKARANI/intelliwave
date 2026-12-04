export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['p."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`p.status=$${params.length}`) }
  const rows = await pool.query(
    `SELECT p.*, f.name AS "standName" FROM "HarvestPermit" p LEFT JOIN "ForestStand" f ON f.id=p."standId"
     WHERE ${where.join(' AND ')} ORDER BY p."createdAt" DESC LIMIT 200`, params)
  return NextResponse.json({ permits: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { standId, permitType, holderName, holderPhone, kfsLicenseNo, volumeM3, species, validFrom, validTo, feeKes, paymentRef, notes } = b || {}
    if (!standId || !holderName || !volumeM3 || !validFrom || !validTo || feeKes == null) return NextResponse.json({ error: 'Required fields missing' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const permitNo = `HVP-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "HarvestPermit" (id,"organizationId","standId","permitNo","permitType","holderName","holderPhone","kfsLicenseNo","volumeM3",species,"validFrom","validTo","feeKes","paidKes","paymentRef",status,notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,0,$14,'PENDING',$15,$16,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, standId, permitNo, permitType || 'HARVEST', holderName, holderPhone || null, kfsLicenseNo || null, Number(volumeM3), species || null, validFrom, validTo, Number(feeKes), paymentRef || null, notes || null, s.userId])
    return NextResponse.json({ permit: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, paidKes } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status=$3`]; const vals: any[] = [id, s.organizationId, status]
    if (paidKes != null) { vals.push(paidKes); sets.push(`"paidKes"=$${vals.length}`) }
    const r = await pool.query(`UPDATE "HarvestPermit" SET ${sets.join(', ')}, "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ permit: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}