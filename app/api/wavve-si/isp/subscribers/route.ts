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
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`("fullName" ILIKE $${params.length} OR phone ILIKE $${params.length})`) }
    const res = await pool.query(
      `SELECT s.*, (
        SELECT COUNT(*)::int FROM "isp_subscription" ss WHERE ss."subscriberId" = s.id AND ss.status = 'ACTIVE'
      ) AS "activeSubscriptions"
       FROM "isp_subscriber" s WHERE ${where.join(' AND ')} ORDER BY s."fullName" LIMIT 500`, params)
    return NextResponse.json({ subscribers: res.rows, total: res.rows.length })
  } catch (e: any) {
    console.error('[isp subscribers GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { fullName, phone, email, nationalId, physicalAddress, gpsLatitude, gpsLongitude, notes } = b || {}
    if (!fullName || !phone) return NextResponse.json({ error: 'fullName and phone required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "isp_subscriber"
       (id, "organizationId", "fullName", phone, email, "nationalId", "physicalAddress",
        "gpsLatitude", "gpsLongitude", notes, status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ACTIVE',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, fullName, phone, email || null, nationalId || null,
       physicalAddress || null, gpsLatitude != null ? Number(gpsLatitude) : null,
       gpsLongitude != null ? Number(gpsLongitude) : null, notes || null])
    return NextResponse.json({ subscriber: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[isp subscribers POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}