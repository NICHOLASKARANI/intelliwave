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
      `SELECT l.*, p.title AS "propertyTitle", p.address AS "propertyAddress", p."propertyType" AS "propertyType"
       FROM "PropListing" l LEFT JOIN "PropProperty" p ON p.id = l."propertyId"
       WHERE ${where.join(' AND ')}
       ORDER BY l."listedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ listings: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { propertyId, listingType, listedPrice, currency, availableFrom, availableUntil, agentName, agentPhone, description, notes } = body || {}
    if (!propertyId || listedPrice === undefined) return NextResponse.json({ error: 'propertyId and listedPrice required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "PropListing"
       (id, "organizationId", "propertyId", "listingType", "listedPrice", currency, "availableFrom", "availableUntil",
        "agentName", "agentPhone", status, description, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,$8::timestamp,$9,$10,'ACTIVE',$11,$12,$13,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, propertyId, listingType || 'RENT', listedPrice, currency || 'KES',
       availableFrom || null, availableUntil || null, agentName || null, agentPhone || null,
       description || null, notes || null, session.userId])
    return NextResponse.json({ listing: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[listing POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}