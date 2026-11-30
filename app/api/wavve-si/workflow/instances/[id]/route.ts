export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const inst = await pool.query(
      `SELECT i.*, w.name AS "workflowName" FROM "WorkflowInstance" i
       LEFT JOIN "WorkflowDef" w ON w.id = i."workflowId"
       WHERE i.id = $1 AND i."organizationId" = $2`,
      [params.id, s.organizationId])
    if (inst.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const actions = await pool.query(
      `SELECT * FROM "WorkflowAction" WHERE "instanceId" = $1 ORDER BY "createdAt" ASC`, [params.id])
    const steps = await pool.query(
      `SELECT * FROM "WorkflowStepDef" WHERE "workflowId" = $1 ORDER BY "stepOrder" ASC`,
      [inst.rows[0].workflowId])
    return NextResponse.json({ instance: inst.rows[0], actions: actions.rows, steps: steps.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { action, comment } = body || {}
    if (!['APPROVE', 'REJECT', 'COMMENT', 'CANCEL'].includes(action))
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const inst = await client.query(
        `SELECT * FROM "WorkflowInstance" WHERE id = $1 AND "organizationId" = $2 FOR UPDATE`,
        [params.id, s.organizationId])
      if (inst.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Not found' }, { status: 404 }) }
      const row = inst.rows[0]
      if (row.status !== 'IN_PROGRESS') {
        await client.query('ROLLBACK')
        return NextResponse.json({ error: `Instance is ${row.status}` }, { status: 400 })
      }

      let newStatus = 'IN_PROGRESS'
      let newStep = row.currentStepOrder

      if (action === 'APPROVE') {
        const steps = await client.query(
          `SELECT * FROM "WorkflowStepDef" WHERE "workflowId" = $1 ORDER BY "stepOrder" ASC`, [row.workflowId])
        const curr = steps.rows.find((x: any) => x.stepOrder === row.currentStepOrder)
        if (!curr) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Current step missing' }, { status: 500 }) }
        if (curr.nextStepOrder) {
          const next = steps.rows.find((x: any) => x.stepOrder === curr.nextStepOrder)
          if (next) newStep = next.stepOrder
          else newStatus = 'COMPLETED'
        } else {
          const idx = steps.rows.findIndex((x: any) => x.stepOrder === curr.stepOrder)
          if (idx >= 0 && idx < steps.rows.length - 1) newStep = steps.rows[idx + 1].stepOrder
          else newStatus = 'COMPLETED'
        }
      } else if (action === 'REJECT') {
        newStatus = 'REJECTED'
      } else if (action === 'CANCEL') {
        newStatus = 'CANCELLED'
      }

      await client.query(
        `UPDATE "WorkflowInstance" SET status = $1, "currentStepOrder" = $2, "updatedAt" = NOW(),
         "completedAt" = CASE WHEN $1 IN ('COMPLETED','REJECTED','CANCELLED') THEN NOW() ELSE "completedAt" END
         WHERE id = $3`,
        [newStatus, newStep, params.id])

      await client.query(
        `INSERT INTO "WorkflowAction"
         (id, "organizationId", "instanceId", "stepOrder", "actionType", "actorId", "actorName", comment, payload, "createdAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'{}'::jsonb,NOW())`,
        [require('crypto').randomUUID(), s.organizationId, params.id, row.currentStepOrder,
         action, s.userId, s.name || s.email, comment || null])
      await client.query('COMMIT')
    } catch (err) { await client.query('ROLLBACK'); throw err }
    finally { client.release() }

    const out = await pool.query(`SELECT * FROM "WorkflowInstance" WHERE id = $1`, [params.id])
    return NextResponse.json({ instance: out.rows[0] })
  } catch (e: any) {
    console.error('[instance action]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}