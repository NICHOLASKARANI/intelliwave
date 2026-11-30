export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const res = await pool.query(
      `SELECT * FROM "InsuranceClaim" WHERE ${where.join(' AND ')}
       ORDER BY "submittedAt" DESC LIMIT 100`, params)
    return NextResponse.json({ claims: res.rows })
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { policyId, prescriptionId, patientName, insurerName, claimAmount, notes } = body || {}
    if (!patientName || !insurerName || !claimAmount) {
      return NextResponse.json({ error: 'patientName, insurerName, claimAmount required' }, { status: 400 })
    }
    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "InsuranceClaim" WHERE "organizationId" = $1 AND "claimNumber" LIKE $2`,
      [session.organizationId, `CLM-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const claimNumber = `CLM-${dateStr}-${seq}`
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "InsuranceClaim"
       (id, "organizationId", "claimNumber", "policyId", "prescriptionId", "patientName", "insurerName",
        "claimAmount", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING',$9,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, claimNumber, policyId || null, prescriptionId || null,
       patientName, insurerName, claimAmount, notes || null])
    return NextResponse.json({ claim: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[claim POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}