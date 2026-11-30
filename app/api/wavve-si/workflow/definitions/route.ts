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
    const category = sp.get('category')
    const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (category) { params.push(category); where.push(`category = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`) }

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM "WorkflowDef" WHERE ${where.join(' AND ')}`, params)

    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT w.*,
        (SELECT COUNT(*)::int FROM "WorkflowStepDef" st WHERE st."workflowId" = w.id) AS "stepCount",
        (SELECT COUNT(*)::int FROM "WorkflowInstance" i WHERE i."workflowId" = w.id AND i.status = 'IN_PROGRESS') AS "activeCount"
       FROM "WorkflowDef" w
       WHERE ${where.join(' AND ')}
       ORDER BY w."updatedAt" DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`, params)

    return NextResponse.json({ workflows: rowsRes.rows, total: countRes.rows[0].total })
  } catch (e: any) {
    console.error('[wf GET]', e?.message)
    return NextResponse.json({ error: 'Failed to load workflows' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, description, category, triggerType, triggerEvent, steps, formId } = body || {}
    if (!name || !name.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `INSERT INTO "WorkflowDef"
         (id, "organizationId", name, description, category, "triggerType", "triggerEvent", status, version, "createdBy", "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,'DRAFT',1,$8,NOW(),NOW())`,
        [id, s.organizationId, name.trim(), description || null,
         category || 'GENERAL', triggerType || 'MANUAL', triggerEvent || null, s.userId])

      if (Array.isArray(steps)) {
        let order = 1
        for (const st of steps) {
          await client.query(
            `INSERT INTO "WorkflowStepDef"
             (id, "organizationId", "workflowId", "stepOrder", "stepType", name, config,
              "approverRole", "approverUserId", "formId", "nextStepOrder", "falseStepOrder", "createdAt", "updatedAt")
             VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,NOW(),NOW())`,
            [require('crypto').randomUUID(), s.organizationId, id, order,
             st.stepType || 'APPROVAL', st.name || `Step ${order}`,
             JSON.stringify(st.config || {}), st.approverRole || null, st.approverUserId || null,
             st.formId || formId || null, st.nextStepOrder || null, st.falseStepOrder || null])
          order++
        }
      }
      await client.query('COMMIT')

      const row = await pool.query(`SELECT * FROM "WorkflowDef" WHERE id = $1`, [id])
      return NextResponse.json({ workflow: row.rows[0] }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err }
    finally { client.release() }
  } catch (e: any) {
    console.error('[wf POST]', e?.message)
    return NextResponse.json({ error: 'Failed to create workflow' }, { status: 500 })
  }
}