export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "PropProperty" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [listingsRes, leasesRes, maintRes] = await Promise.all([
      pool.query(`SELECT * FROM "PropListing" WHERE "propertyId" = $1 ORDER BY "listedAt" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "PropLease" WHERE "propertyId" = $1 ORDER BY "createdAt" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "PropMaintenanceRequest" WHERE "propertyId" = $1 ORDER BY "reportedAt" DESC LIMIT 50`, [params.id]),
    ])
    return NextResponse.json({ property: res.rows[0], listings: listingsRes.rows, leases: leasesRes.rows, maintenance: maintRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const allowed = ['title','propertyType','address','city','state','country','postalCode','bedrooms','bathrooms','areaSqft','yearBuilt','description','coverImageUrl','ownerName','ownerPhone','ownerEmail','status','notes']
    const sets: string[] = []; const vals: any[] = []
    for (const k of allowed) {
      if (body[k] !== undefined) { vals.push(body[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "PropProperty" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ property: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `UPDATE "PropProperty" SET status = 'INACTIVE', "updatedAt" = NOW() WHERE id = $1 AND "organizationId" = $2 RETURNING id`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}