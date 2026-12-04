export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT f.*, c."className" AS "className"
       FROM "SchoolFeeStructure" f LEFT JOIN "SchoolClass" c ON c.id = f."classId"
       WHERE f."organizationId" = $1 ORDER BY f."createdAt" DESC LIMIT 100`, [session.organizationId])
    return NextResponse.json({ fees: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { feeName, classId, classLevel, term, year, amount, currency, dueDate, description } = body || {}
    if (!feeName || amount === undefined) return NextResponse.json({ error: 'feeName and amount required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SchoolFeeStructure"
       (id, "organizationId", "feeName", "classId", "classLevel", term, year, amount, currency, "dueDate", description, status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::timestamp,$11,'ACTIVE',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, feeName, classId || null, classLevel || null, term || null,
       year ? parseInt(year) : null, amount, currency || 'KES', dueDate || null, description || null])
    return NextResponse.json({ fee: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[fee POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}