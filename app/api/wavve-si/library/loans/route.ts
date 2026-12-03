export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['l."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`l.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT l.*, b.title AS "bookTitle", b.author AS "bookAuthor"
       FROM "BookLoan" l LEFT JOIN "Book" b ON b.id = l."bookId"
       WHERE ${where.join(' AND ')}
       ORDER BY l."borrowedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ loans: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { bookId, memberName, memberPhone, memberId, dueAt, notes } = body || {}
    if (!bookId || !memberName || !dueAt) {
      return NextResponse.json({ error: 'bookId, memberName, dueAt required' }, { status: 400 })
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const bookRes = await client.query(
        `SELECT id, "availableCopies", "totalCopies" FROM "Book" WHERE id = $1 AND "organizationId" = $2 FOR UPDATE`,
        [bookId, session.organizationId])
      if (bookRes.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Book not found' }, { status: 404 }) }
      if (Number(bookRes.rows[0].availableCopies) <= 0) {
        await client.query('ROLLBACK')
        return NextResponse.json({ error: 'No copies available' }, { status: 400 })
      }

      const id = require('crypto').randomUUID()
      const loanRes = await client.query(
        `INSERT INTO "BookLoan"
         (id, "organizationId", "bookId", "memberId", "memberName", "memberPhone", "borrowedAt", "dueAt", status, notes, "issuedBy", "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,NOW(),$7::timestamp,'BORROWED',$8,$9,NOW(),NOW()) RETURNING *`,
        [id, session.organizationId, bookId, memberId || null, memberName, memberPhone || null,
         dueAt, notes || null, session.userId])

      await client.query(
        `UPDATE "Book" SET "availableCopies" = "availableCopies" - 1, "updatedAt" = NOW() WHERE id = $1`,
        [bookId])

      await client.query('COMMIT')
      return NextResponse.json({ loan: loanRes.rows[0] }, { status: 201 })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[loan POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}