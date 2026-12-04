export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const sp = req.nextUrl.searchParams
  const status = sp.get('status'); const bloodType = sp.get('bloodType'); const component = sp.get('component')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status=$${params.length}`) }
  if (bloodType) { params.push(bloodType); where.push(`"bloodType"=$${params.length}`) }
  if (component) { params.push(component); where.push(`component=$${params.length}`) }
  const rows = await pool.query(`SELECT * FROM "BloodUnit" WHERE ${where.join(' AND ')} ORDER BY "expiresAt" ASC LIMIT 300`, params)
  return NextResponse.json({ units: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { donationId, bloodType, component, volumeMl, expiresAt, storageLocation, costKes } = b || {}
    if (!donationId || !bloodType || !volumeMl || !expiresAt) return NextResponse.json({ error: 'donationId, bloodType, volumeMl, expiresAt required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const unitNo = `UNT-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "BloodUnit" (id,"organizationId","donationId","unitNo","bloodType",component,"volumeMl","collectedAt","expiresAt","storageLocation",status,"costKes","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(),$8,$9,'AVAILABLE',$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, donationId, unitNo, bloodType, component || 'WHOLE', Number(volumeMl), expiresAt, storageLocation || null, costKes ?? null])
    return NextResponse.json({ unit: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}