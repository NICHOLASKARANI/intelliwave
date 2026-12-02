export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['DRAFT','PUBLISHED','EVALUATING','AWARDED','CANCELLED','CLOSED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "MedicalTender" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const bidsRes = await pool.query(
      `SELECT * FROM "TenderBid" WHERE "tenderId" = $1 ORDER BY "bidAmount" ASC`, [params.id])
    return NextResponse.json({ tender: res.rows[0], bids: bidsRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, title, description, category, estimatedValue, closingAt, notes, awardedBidId, awardedSupplierId } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (title !== undefined) { vals.push(title); sets.push(`title = $${vals.length}`) }
    if (description !== undefined) { vals.push(description); sets.push(`description = $${vals.length}`) }
    if (category !== undefined) { vals.push(category); sets.push(`category = $${vals.length}`) }
    if (estimatedValue !== undefined) { vals.push(estimatedValue); sets.push(`"estimatedValue" = $${vals.length}`) }
    if (closingAt !== undefined) { vals.push(closingAt); sets.push(`"closingAt" = $${vals.length}::timestamp`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (awardedBidId !== undefined) { vals.push(awardedBidId); sets.push(`"awardedBidId" = $${vals.length}`) }
    if (awardedSupplierId !== undefined) { vals.push(awardedSupplierId); sets.push(`"awardedSupplierId" = $${vals.length}`) }
    if (status === 'PUBLISHED') sets.push(`"publishedAt" = COALESCE("publishedAt", NOW())`)
    if (status === 'AWARDED') sets.push(`"awardedAt" = NOW()`)

    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)

    const res = await pool.query(
      `UPDATE "MedicalTender" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ tender: res.rows[0] })
  } catch (error: any) {
    console.error('[tender PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}