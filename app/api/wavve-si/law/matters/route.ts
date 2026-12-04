export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  clientId: z.string().min(1),
  title: z.string().trim().min(1).max(300),
  matterType: z.enum(['LITIGATION','CORPORATE','CONVEYANCING','FAMILY','CRIMINAL','EMPLOYMENT','IP','TAX','OTHER']).default('LITIGATION'),
  description: z.string().max(2000).optional().nullable(),
  court: z.string().max(200).optional().nullable(),
  opposingParty: z.string().max(200).optional().nullable(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).default('NORMAL'),
  leadLawyer: z.string().max(120).optional().nullable(),
  feeStructure: z.enum(['HOURLY','FLAT','CONTINGENCY','RETAINER']).default('HOURLY'),
  retainerKes: z.number().nonnegative().optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const type = sp.get('type')
    const q = sp.get('q')
    const where = ['m."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`m.status = $${params.length}`) }
    if (type) { params.push(type); where.push(`m."matterType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(m.title ILIKE $${params.length} OR m."matterNumber" ILIKE $${params.length})`) }
    const r = await pool.query(
      `SELECT m.*, c.name AS "clientName",
        (SELECT COUNT(*)::int FROM "LawTask" t WHERE t."matterId"=m.id AND t.status<>'DONE') AS "openTasks",
        (SELECT COALESCE(SUM("amountKes"),0)::float FROM "LawTimeEntry" te WHERE te."matterId"=m.id AND te."invoiced"=FALSE) AS "unbilledKes"
       FROM "LawMatter" m LEFT JOIN "LawClient" c ON c.id=m."clientId"
       WHERE ${where.join(' AND ')} ORDER BY m."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ matters: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = CreateSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const own = await pool.query(`SELECT id FROM "LawClient" WHERE id=$1 AND "organizationId"=$2`, [d.clientId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g,'')
    const seq = await pool.query(`SELECT COUNT(*)::int AS c FROM "LawMatter" WHERE "organizationId"=$1 AND "matterNumber" LIKE $2`, [s.organizationId, `MAT-${dateStr}-%`])
    const matterNumber = `MAT-${dateStr}-${String(seq.rows[0].c + 1).padStart(3,'0')}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "LawMatter" (id,"organizationId","clientId","matterNumber",title,"matterType",description,court,"opposingParty",status,priority,"openedAt","leadLawyer","feeStructure","retainerKes","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN',$10,NOW(),$11,$12,$13,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.clientId, matterNumber, d.title, d.matterType, d.description || null,
       d.court || null, d.opposingParty || null, d.priority, d.leadLawyer || null, d.feeStructure, d.retainerKes ?? null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'LawMatter', entityId: id }) } catch {}
    return NextResponse.json({ matter: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}