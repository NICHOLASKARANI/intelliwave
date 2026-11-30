export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID_STATUSES = ['DRAFT', 'ACTIVE', 'ARCHIVED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const wf = await pool.query(
      `SELECT * FROM "WorkflowDef" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, s.organizationId])
    if (wf.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const steps = await pool.query(
      `SELECT * FROM "WorkflowStepDef" WHERE "workflowId" = $1 ORDER BY "stepOrder" ASC`, [params.id])
    const recent = await pool.query(
      `SELECT id, status, "startedBy", "startedAt" FROM "WorkflowInstance"
       WHERE "workflowId" = $1 AND "organizationId" = $2
       ORDER BY "startedAt" DESC LIMIT 10`, [params.id, s.organizationId])
    return NextResponse.json({ workflow: wf.rows[0], steps: steps.rows, recentInstances: recent.rows })
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, description, category, status, triggerType, triggerEvent, steps } = body || {}
    if (status && !VALID_STATUSES.includes(status))
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const sets: string[] = []
      const vals: any[] = []
      if (name !== undefined) { vals.push(name); sets.push(`name = $${vals.length}`) }
      if (description !== undefined) { vals.push(description); sets.push(`description = $${vals.length}`) }
      if (category !== undefined) { vals.push(category); sets.push(`category = $${vals.length}`) }
      if (status !== undefined) { vals.push(status); sets.push(`status = $${vals.length}`) }
      if (triggerType !== undefined) { vals.push(triggerType); sets.push(`"triggerType" = $${vals.length}`) }
      if (triggerEvent !== undefined) { vals.push(triggerEvent); sets.push(`"triggerEvent" = $${vals.length}`) }
      if (sets.length > 0) {
        sets.push(`"updatedAt" = NOW()`)
        vals.push(params.id); vals.push(s.organizationId)
        const r = await client.query(
          `UPDATE "WorkflowDef" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length}`, vals)
        if (r.rowCount === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Not found' }, { status: 404 }) }
      }
      if (Array.isArray(steps)) {
        await client.query(`DELETE FROM "WorkflowStepDef" WHERE "workflowId" = $1 AND "organizationId" = $2`, [params.id, s.organizationId])
        let order = 1
        for (const st of steps) {
          await client.query(
            `INSERT INTO "WorkflowStepDef"
             (id, "organizationId", "workflowId", "stepOrder", "stepType", name, config,
              "approverRole", "approverUserId", "formId", "nextStepOrder", "falseStepOrder", "createdAt", "updatedAt")
             VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,NOW(),NOW())`,
            [require('crypto').randomUUID(), s.organizationId, params.id, order,
             st.stepType || 'APPROVAL', st.name || `Step ${order}`,
             JSON.stringify(st.config || {}), st.approverRole || null, st.approverUserId || null,
             st.formId || null, st.nextStepOrder || null, st.falseStepOrder || null])
          order++
        }
      }
      await client.query('COMMIT')
      const row = await pool.query(`SELECT * FROM "WorkflowDef" WHERE id = $1`, [params.id])
      return NextResponse.json({ workflow: row.rows[0] })
    } catch (err) { await client.query('ROLLBACK'); throw err }
    finally { client.release() }
  } catch (e: any) {
    console.error('[wf PATCH]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "WorkflowInstance"
       WHERE "workflowId" = $1 AND "organizationId" = $2 AND status = 'IN_PROGRESS'`,
      [params.id, s.organizationId])
    if (active.rows[0].c > 0)
      return NextResponse.json({ error: 'Cannot delete: active instances exist. Archive instead.' }, { status: 409 })
    const r = await pool.query(
      `DELETE FROM "WorkflowDef" WHERE id = $1 AND "organizationId" = $2 RETURNING id`,
      [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}