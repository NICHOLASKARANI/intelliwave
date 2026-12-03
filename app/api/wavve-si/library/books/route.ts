export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const q = sp.get('q')
    const category = sp.get('category')
    const status = sp.get('status')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (category) { params.push(category); where.push(`category = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(title ILIKE $${params.length} OR author ILIKE $${params.length} OR isbn ILIKE $${params.length})`) }

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM "Book" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT * FROM "Book" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ books: rowsRes.rows, total: countRes.rows[0].total })
  } catch (error: any) {
    console.error('[book GET]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { isbn, title, author, publisher, category, edition, publishedYear, language, description, coverUrl, totalCopies, shelfLocation, isEbook, ebookUrl, tags, notes } = body || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })

    const total = parseInt(totalCopies) || 1
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "Book"
       (id, "organizationId", isbn, title, author, publisher, category, edition, "publishedYear", language, description, "coverUrl",
        "totalCopies", "availableCopies", "shelfLocation", status, "isEbook", "ebookUrl", tags, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13,$14,'ACTIVE',$15,$16,$17,$18,$19,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, isbn || null, title, author || null, publisher || null, category || null,
       edition || null, publishedYear ? parseInt(publishedYear) : null, language || 'English', description || null, coverUrl || null,
       total, shelfLocation || null, isEbook || false, ebookUrl || null, tags || null, notes || null, session.userId])
    return NextResponse.json({ book: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[book POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}