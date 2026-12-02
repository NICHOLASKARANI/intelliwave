export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['m."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`m.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT m.*, (SELECT COUNT(*) FROM "TenderBid" b WHERE b."tenderId" = m.id)::int AS "bidCount"
       FROM "MedicalTender" m WHERE ${where.join(' AND ')}
       ORDER BY m."createdAt" DESC LIMIT 100`, params)
    return NextResponse.json({ tenders: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { title, description, category, estimatedValue, currency, publishedAt, closingAt, notes } = body || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "MedicalTender" WHERE "organizationId" = $1 AND "tenderNumber" LIKE $2`,
      [session.organizationId, `MT-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const tenderNumber = `MT-${dateStr}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "MedicalTender"
       (id, "organizationId", "tenderNumber", title, description, category, "estimatedValue", currency,
        "publishedAt", "closingAt", status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::timestamp,$10::timestamp,'DRAFT',$11,$12,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, tenderNumber, title, description || null, category || null,
       estimatedValue || null, currency || 'KES', publishedAt || null, closingAt || null,
       notes || null, session.userId])
    return NextResponse.json({ tender: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[tender POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}