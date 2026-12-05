export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  subject: z.string().trim().min(1).max(300),
  description: z.string().max(4000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  moduleSource: z.string().max(60).optional().nullable(),
  reporterName: z.string().max(120).optional().nullable(),
  reporterEmail: z.string().email().optional().nullable().or(z.literal('').transform(() => null)),
  reporterPhone: z.string().max(30).optional().nullable(),
  assigneeName: z.string().max(120).optional().nullable(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).default('NORMAL'),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const priority = sp.get('priority')
    const moduleSource = sp.get('moduleSource')
    const q = sp.get('q')
    const where = ['t."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`t.status = $${params.length}`) }
    if (priority) { params.push(priority); where.push(`t.priority = $${params.length}`) }
    if (moduleSource) { params.push(moduleSource); where.push(`t."moduleSource" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(t.subject ILIKE $${params.length} OR t."ticketNumber" ILIKE $${params.length})`) }
    const r = await pool.query(
      `SELECT t.*, c.name AS "categoryName",
        s."dueAt", s."breachedAt",
        (SELECT COUNT(*)::int FROM "IssueComment" cm WHERE cm."ticketId"=t.id) AS "commentCount"
       FROM "IssueTicket" t LEFT JOIN "IssueCategory" c ON c.id=t."categoryId"
       LEFT JOIN "IssueSla" s ON s."ticketId"=t.id
       WHERE ${where.join(' AND ')} ORDER BY 
         CASE t.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END,
         t."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ tickets: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const parsed = CreateSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
  const d = parsed.data
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    // Fetch category SLA hours (or fallback to 48)
    let slaHours = 48
    let priority = d.priority
    if (d.categoryId) {
      const cat = await client.query(`SELECT "defaultSlaHours", "defaultPriority" FROM "IssueCategory" WHERE id=$1 AND "organizationId"=$2`, [d.categoryId, s.organizationId])
      if (cat.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Category not found' }, { status: 404 }) }
      slaHours = Number(cat.rows[0].defaultSlaHours) || 48
      if (!body.priority) priority = cat.rows[0].defaultPriority || 'NORMAL'
    }
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g,'')
    const seq = await client.query(`SELECT COUNT(*)::int AS c FROM "IssueTicket" WHERE "organizationId"=$1 AND "ticketNumber" LIKE $2`, [s.organizationId, `ISS-${dateStr}-%`])
    const ticketNumber = `ISS-${dateStr}-${String(seq.rows[0].c + 1).padStart(4,'0')}`
    const id = require('crypto').randomUUID()
    const r = await client.query(
      `INSERT INTO "IssueTicket" (id,"organizationId","ticketNumber","categoryId",subject,description,"moduleSource","reporterName","reporterEmail","reporterPhone","assigneeName",priority,status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'OPEN',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, ticketNumber, d.categoryId || null, d.subject, d.description || null,
       d.moduleSource || null, d.reporterName || null, d.reporterEmail || null, d.reporterPhone || null,
       d.assigneeName || null, priority]
    )
    // Auto-create SLA row
    const dueAt = new Date(Date.now() + slaHours * 3600 * 1000)
    await client.query(`INSERT INTO "IssueSla" (id,"organizationId","ticketId","targetHours","dueAt","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5::timestamp,NOW(),NOW())`, [require('crypto').randomUUID(), s.organizationId, id, slaHours, dueAt.toISOString()])
    // Log activity
    await client.query(`INSERT INTO "IssueActivity" (id,"organizationId","ticketId",action,actor,note,"createdAt") VALUES ($1,$2,$3,'CREATED',$4,$5,NOW())`, [require('crypto').randomUUID(), s.organizationId, id, s.userId || null, `Ticket ${ticketNumber} created`])
    await client.query('COMMIT')
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'IssueTicket', entityId: id }) } catch {}
    return NextResponse.json({ ticket: r.rows[0] }, { status: 201 })
  } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
}