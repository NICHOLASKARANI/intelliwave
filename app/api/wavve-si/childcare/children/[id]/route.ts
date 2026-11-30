export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const c = await pool.query(`SELECT * FROM "ccare_child" WHERE id = $1 AND "organizationId" = $2`, [params.id, session.organizationId])
    if (!c.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const guardians = await pool.query(
      `SELECT g.*, cg.relationship, cg."isPrimary", cg."isAuthorizedPickup"
       FROM "ccare_guardian" g
       JOIN "ccare_child_guardian" cg ON cg."guardianId" = g.id
       WHERE cg."childId" = $1 ORDER BY cg."isPrimary" DESC, g."fullName"`, [params.id])
    return NextResponse.json({ child: c.rows[0], guardians: guardians.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const allowed = ['firstName','lastName','gender','roomClass','status','allergies','medicalNotes','notes','dateOfBirth']
    const sets: string[] = []
    const vals: any[] = []
    for (const k of allowed) {
      if (b[k] !== undefined) { vals.push(b[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id, session.organizationId)
    const r = await pool.query(
      `UPDATE "ccare_child" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ child: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}