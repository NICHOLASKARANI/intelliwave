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
    const propertyType = sp.get('propertyType')
    const status = sp.get('status')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (propertyType) { params.push(propertyType); where.push(`"propertyType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(title ILIKE $${params.length} OR "propertyCode" ILIKE $${params.length} OR address ILIKE $${params.length})`) }

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM "PropProperty" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT * FROM "PropProperty" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ properties: rowsRes.rows, total: countRes.rows[0].total })
  } catch (error: any) {
    console.error('[prop GET]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { title, propertyType, address, city, state, country, postalCode, bedrooms, bathrooms, areaSqft, yearBuilt, description, coverImageUrl, ownerName, ownerPhone, ownerEmail, notes } = body || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })

    const today = new Date()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "PropProperty" WHERE "organizationId" = $1`,
      [session.organizationId])
    const seq = String(seqRes.rows[0].c + 1).padStart(5, '0')
    const propertyCode = `PROP-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "PropProperty"
       (id, "organizationId", "propertyCode", title, "propertyType", address, city, state, country, "postalCode",
        bedrooms, bathrooms, "areaSqft", "yearBuilt", description, "coverImageUrl", "ownerName", "ownerPhone", "ownerEmail", status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,'ACTIVE',$20,$21,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, propertyCode, title, propertyType || 'RESIDENTIAL', address || null, city || null, state || null,
       country || 'Kenya', postalCode || null, bedrooms ? parseInt(bedrooms) : null, bathrooms ? parseInt(bathrooms) : null,
       areaSqft || null, yearBuilt ? parseInt(yearBuilt) : null, description || null, coverImageUrl || null,
       ownerName || null, ownerPhone || null, ownerEmail || null, notes || null, session.userId])
    return NextResponse.json({ property: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[prop POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}