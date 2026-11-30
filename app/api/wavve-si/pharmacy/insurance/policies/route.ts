export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "InsurancePolicy" WHERE "organizationId" = $1
       ORDER BY "createdAt" DESC LIMIT 100`, [session.organizationId])
    return NextResponse.json({ policies: res.rows })
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { policyNumber, insurerName, patientName, patientId, memberNumber, coveragePercent, validFrom, validTo, notes } = body || {}
    if (!policyNumber || !insurerName || !patientName) {
      return NextResponse.json({ error: 'policyNumber, insurerName, patientName required' }, { status: 400 })
    }
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "InsurancePolicy"
       (id, "organizationId", "policyNumber", "insurerName", "patientName", "patientId", "memberNumber",
        "coveragePercent", "validFrom", "validTo", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::timestamp,$10::timestamp,'ACTIVE',$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, policyNumber, insurerName, patientName, patientId || null, memberNumber || null,
       coveragePercent || 80, validFrom || null, validTo || null, notes || null])
    return NextResponse.json({ policy: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[policy POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}