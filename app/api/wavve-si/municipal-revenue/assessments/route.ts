export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status'); const county = req.nextUrl.searchParams.get('county')
  const where = ['a."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`a.status=$${params.length}`) }
  if (county) { params.push(county); where.push(`a.county=$${params.length}`) }
  const r = await pool.query(
    `SELECT a.*, rt.name AS "rateName" FROM "MunicipalAssessment" a LEFT JOIN "MunicipalRate" rt ON rt.id=a."rateId"
     WHERE ${where.join(' AND ')} ORDER BY a."createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ assessments: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { rateId, payerName, payerPhone, payerEmail, propertyRef, propertyAddress, county, ward, fiscalYear, baseValueKes, computedKes, dueDate, notes } = b || {}
    if (!rateId || !payerName || computedKes == null) return NextResponse.json({ error: 'rateId, payerName, computedKes required' }, { status: 400 })
    const rate = await pool.query(`SELECT id FROM "MunicipalRate" WHERE id=$1 AND "organizationId"=$2`, [rateId, s.organizationId])
    if (rate.rows.length === 0) return NextResponse.json({ error: 'Rate not found' }, { status: 404 })
    const today = new Date(); const seq = String(Date.now()).slice(-6)
    const assessmentNo = `ASM-${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MunicipalAssessment"
       (id,"organizationId","rateId","assessmentNo","payerName","payerPhone","payerEmail","propertyRef","propertyAddress",county,ward,"fiscalYear","baseValueKes","computedKes","paidKes",status,"dueDate",notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,0,'OPEN',$15,$16,$17,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, rateId, assessmentNo, payerName, payerPhone || null, payerEmail || null, propertyRef || null, propertyAddress || null, county || null, ward || null, fiscalYear || null, baseValueKes ?? null, Number(computedKes), dueDate || null, notes || null, s.userId])
    return NextResponse.json({ assessment: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[asm POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}