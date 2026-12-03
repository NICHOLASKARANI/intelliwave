export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const FINE_PER_DAY = 20

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT l.*, b.title AS "bookTitle", b.author AS "bookAuthor"
       FROM "BookLoan" l LEFT JOIN "Book" b ON b.id = l."bookId"
       WHERE l.id = $1 AND l."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ loan: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { action, notes } = body || {}
    if (!['return', 'renew'].includes(action)) return NextResponse.json({ error: 'action must be return or renew' }, { status: 400 })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const loanRes = await client.query(
        `SELECT * FROM "BookLoan" WHERE id = $1 AND "organizationId" = $2 FOR UPDATE`,
        [params.id, session.organizationId])
      if (loanRes.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Not found' }, { status: 404 }) }
      const loan = loanRes.rows[0]
      if (loan.status !== 'BORROWED' && loan.status !== 'OVERDUE') {
        await client.query('ROLLBACK')
        return NextResponse.json({ error: 'Loan not active' }, { status: 400 })
      }

      if (action === 'return') {
        const now = new Date()
        const dueDate = new Date(loan.dueAt)
        const daysOverdue = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)))
        const fine = daysOverdue * FINE_PER_DAY

        await client.query(
          `UPDATE "BookLoan" SET status = 'RETURNED', "returnedAt" = NOW(), "fineAmount" = $1, notes = COALESCE($2, notes), "updatedAt" = NOW()
           WHERE id = $3`,
          [fine > 0 ? fine : null, notes || null, params.id])

        await client.query(
          `UPDATE "Book" SET "availableCopies" = "availableCopies" + 1, "updatedAt" = NOW() WHERE id = $1`,
          [loan.bookId])
      } else {
        const newDue = new Date(loan.dueAt)
        newDue.setDate(newDue.getDate() + 14)
        await client.query(
          `UPDATE "BookLoan" SET "dueAt" = $1::timestamp, "renewedCount" = "renewedCount" + 1, "updatedAt" = NOW() WHERE id = $2`,
          [newDue.toISOString(), params.id])
      }

      await client.query('COMMIT')
      const updated = await pool.query(`SELECT * FROM "BookLoan" WHERE id = $1`, [params.id])
      return NextResponse.json({ loan: updated.rows[0] })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[loan PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}