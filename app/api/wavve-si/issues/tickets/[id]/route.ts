export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['OPEN','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED','CANCELLED']).optional(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).optional(),
  assigneeName: z.string().max(120).nullable().optional(),
  subject: z.string().trim().min(1).max(300).optional(),
  description: z.string().max(4000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const t = await pool.query(`SELECT t.*, c.name AS "categoryName" FROM "IssueTicket" t LEFT JOIN "IssueCategory" c ON c.id=t."categoryId" WHERE t.id=$1 AND t."organizationId"=$2`, [params.id, s.organizationId])
    if (t.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [comments, attachments, sla, activities] = await Promise.all([
      pool.query(`SELECT * FROM "IssueComment" WHERE "ticketId"=$1 ORDER BY "createdAt" ASC`, [params.id]),
      pool.query(`SELECT * FROM "IssueAttachment" WHERE "ticketId"=$1 ORDER BY "createdAt" DESC`, [params.id]),
      pool.query(`SELECT * FROM "IssueSla" WHERE "ticketId"=$1`, [params.id]),
      pool.query(`SELECT * FROM "IssueActivity" WHERE "ticketId"=$1 ORDER BY "createdAt" DESC LIMIT 100`, [params.id]),
    ])
    return NextResponse.json({
      ticket: t.rows[0],
      comments: comments.rows,
      attachments: attachments.rows,
      sla: sla.rows[0] || null,
      activities: activities.rows
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const parsed = PatchSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  const d = parsed.data
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const cur = await client.query(`SELECT status, "assigneeName" FROM "IssueTicket" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (cur.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Not found' }, { status: 404 }) }
    const sets: string[] = []; const vals: any[] = []
    for (const k of ['status','priority','assigneeName','subject','description'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.status === 'RESOLVED') sets.push(`"resolvedAt" = COALESCE("resolvedAt", NOW())`)
    if (d.status === 'CLOSED') sets.push(`"closedAt" = COALESCE("closedAt", NOW())`)
    if (sets.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'No fields' }, { status: 400 }) }
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await client.query(`UPDATE "IssueTicket" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    // Log activities for status / assignment changes
    if (d.status && d.status !== cur.rows[0].status) {
      await client.query(`INSERT INTO "IssueActivity" (id,"organizationId","ticketId",action,"fromValue","toValue",actor,"createdAt") VALUES ($1,$2,$3,'STATUS_CHANGED',$4,$5,$6,NOW())`, [require('crypto').randomUUID(), s.organizationId, params.id, cur.rows[0].status, d.status, s.userId || null])
      // If resolved within SLA, mark sla
      if (d.status === 'RESOLVED') {
        const sla = await client.query(`UPDATE "IssueSla" SET "resolvedWithin" = ("dueAt" > NOW()), "updatedAt" = NOW() WHERE "ticketId"=$1 RETURNING *`, [params.id])
        if (sla.rows.length > 0 && sla.rows[0].resolvedWithin === false) {
          await client.query(`UPDATE "IssueSla" SET "breachedAt" = COALESCE("breachedAt", NOW()) WHERE "ticketId"=$1`, [params.id])
        }
      }
    }
    if (d.assigneeName !== undefined && d.assigneeName !== cur.rows[0].assigneeName) {
      await client.query(`INSERT INTO "IssueActivity" (id,"organizationId","ticketId",action,"fromValue","toValue",actor,"createdAt") VALUES ($1,$2,$3,'ASSIGNED',$4,$5,$6,NOW())`, [require('crypto').randomUUID(), s.organizationId, params.id, cur.rows[0].assigneeName, d.assigneeName, s.userId || null])
    }
    await client.query('COMMIT')
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'IssueTicket', entityId: params.id }) } catch {}
    return NextResponse.json({ ticket: r.rows[0] })
  } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "IssueTicket" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'IssueTicket', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}