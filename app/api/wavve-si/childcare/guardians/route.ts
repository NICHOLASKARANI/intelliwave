export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT g.*, (
        SELECT COUNT(*)::int FROM "ccare_child_guardian" cg WHERE cg."guardianId" = g.id
      ) AS "childCount"
       FROM "ccare_guardian" g WHERE g."organizationId" = $1 ORDER BY g."fullName" LIMIT 500`,
      [session.organizationId])
    return NextResponse.json({ guardians: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { fullName, phone, email, idNumber, address, childLinks } = b || {}
    if (!fullName) return NextResponse.json({ error: 'fullName required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `INSERT INTO "ccare_guardian"
         (id, "organizationId", "fullName", phone, email, "idNumber", address, "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(),NOW())`,
        [id, session.organizationId, fullName, phone || null, email || null, idNumber || null, address || null])
      if (Array.isArray(childLinks)) {
        for (const link of childLinks) {
          if (!link.childId) continue
          await client.query(
            `INSERT INTO "ccare_child_guardian"
             (id, "childId", "guardianId", relationship, "isPrimary", "isAuthorizedPickup", "createdAt")
             VALUES ($1,$2,$3,$4,$5,$6,NOW())`,
            [require('crypto').randomUUID(), link.childId, id,
             link.relationship || 'Guardian', !!link.isPrimary, link.isAuthorizedPickup !== false])
        }
      }
      await client.query('COMMIT')
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
    return NextResponse.json({ id }, { status: 201 })
  } catch (e: any) {
    console.error('[guardians POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}