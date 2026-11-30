export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const q = sp.get('q') || ''
    const status = sp.get('status') || ''
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`("firstName" ILIKE $${params.length} OR "lastName" ILIKE $${params.length})`) }
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const res = await pool.query(
      `SELECT * FROM "ccare_child" WHERE ${where.join(' AND ')} ORDER BY "firstName","lastName" LIMIT 500`, params)
    return NextResponse.json({ children: res.rows, total: res.rows.length })
  } catch (e: any) {
    console.error('[ccare children GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { firstName, lastName, dateOfBirth, gender, roomClass, allergies, medicalNotes, notes } = b || {}
    if (!firstName || !lastName || !dateOfBirth) return NextResponse.json({ error: 'firstName, lastName, dateOfBirth required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "ccare_child"
       (id, "organizationId", "firstName", "lastName", "dateOfBirth", gender, "roomClass",
        allergies, "medicalNotes", notes, status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ACTIVE',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, firstName, lastName, dateOfBirth, gender || null,
       roomClass || null, allergies || null, medicalNotes || null, notes || null])
    return NextResponse.json({ child: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[ccare children POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}