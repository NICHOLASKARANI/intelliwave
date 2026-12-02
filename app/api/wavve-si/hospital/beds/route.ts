export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const wardId = req.nextUrl.searchParams.get('wardId')
    const where = ['b."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (wardId) { params.push(wardId); where.push(`b."wardId" = $${params.length}`) }

    const res = await pool.query(
      `SELECT b.*, w."wardName"
       FROM "Bed" b LEFT JOIN "Ward" w ON w.id = b."wardId"
       WHERE ${where.join(' AND ')}
       ORDER BY w."wardName", b."bedNumber"`, params)
    return NextResponse.json({ beds: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { wardId, bedNumber, bedType, dailyRate, notes } = body || {}
    if (!wardId || !bedNumber) return NextResponse.json({ error: 'wardId and bedNumber required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "Bed"
       (id, "organizationId", "wardId", "bedNumber", "bedType", status, "dailyRate", notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,'AVAILABLE',$6,$7,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, wardId, bedNumber, bedType || 'STANDARD', dailyRate || null, notes || null])
    return NextResponse.json({ bed: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[bed POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}