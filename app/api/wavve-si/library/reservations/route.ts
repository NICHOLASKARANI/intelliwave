export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['r."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`r.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT r.*, b.title AS "bookTitle", b.author AS "bookAuthor"
       FROM "BookReservation" r LEFT JOIN "Book" b ON b.id = r."bookId"
       WHERE ${where.join(' AND ')}
       ORDER BY r."reservedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ reservations: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { bookId, memberName, memberPhone, memberId, notes } = body || {}
    if (!bookId || !memberName) return NextResponse.json({ error: 'bookId and memberName required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "BookReservation"
       (id, "organizationId", "bookId", "memberId", "memberName", "memberPhone", status, notes, "reservedAt", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'PENDING',$7,NOW(),NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, bookId, memberId || null, memberName, memberPhone || null, notes || null])
    return NextResponse.json({ reservation: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[reservation POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}