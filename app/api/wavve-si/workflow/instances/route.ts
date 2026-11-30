export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const workflowId = sp.get('workflowId')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['i."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`i.status = $${params.length}`) }
    if (workflowId) { params.push(workflowId); where.push(`i."workflowId" = $${params.length}`) }

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM "WorkflowInstance" i WHERE ${where.join(' AND ')}`, params)

    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT i.*, w.name AS "workflowName", w.category AS "workflowCategory"
       FROM "WorkflowInstance" i
       LEFT JOIN "WorkflowDef" w ON w.id = i."workflowId"
       WHERE ${where.join(' AND ')}
       ORDER BY i."startedAt" DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ instances: rows.rows, total: countRes.rows[0].total })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { workflowId, subjectType, subjectId, data, assignedTo } = body || {}
    if (!workflowId) return NextResponse.json({ error: 'workflowId required' }, { status: 400 })

    const wf = await pool.query(
      `SELECT status FROM "WorkflowDef" WHERE id = $1 AND "organizationId" = $2`,
      [workflowId, s.organizationId])
    if (wf.rows.length === 0) return NextResponse.json({ error: 'Workflow not found' }, { status: 404 })
    if (wf.rows[0].status !== 'ACTIVE')
      return NextResponse.json({ error: 'Workflow must be ACTIVE to start an instance' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `INSERT INTO "WorkflowInstance"
         (id, "organizationId", "workflowId", status, "currentStepOrder", "startedBy", "assignedTo",
          "subjectType", "subjectId", data, "startedAt", "updatedAt")
         VALUES ($1,$2,$3,'IN_PROGRESS',1,$4,$5,$6,$7,$8::jsonb,NOW(),NOW())`,
        [id, s.organizationId, workflowId, s.userId, assignedTo || null,
         subjectType || null, subjectId || null, JSON.stringify(data || {})])
      await client.query(
        `INSERT INTO "WorkflowAction"
         (id, "organizationId", "instanceId", "stepOrder", "actionType", "actorId", "actorName", payload, "createdAt")
         VALUES ($1,$2,$3,1,'SUBMIT',$4,$5,'{}'::jsonb,NOW())`,
        [require('crypto').randomUUID(), s.organizationId, id, s.userId, s.name || s.email])
      await client.query('COMMIT')
    } catch (err) { await client.query('ROLLBACK'); throw err }
    finally { client.release() }

    const row = await pool.query(`SELECT * FROM "WorkflowInstance" WHERE id = $1`, [id])
    return NextResponse.json({ instance: row.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[instance POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}