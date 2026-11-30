export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT i.*, w.name AS "workflowName",
         (SELECT sd."stepType" FROM "WorkflowStepDef" sd
          WHERE sd."workflowId" = i."workflowId" AND sd."stepOrder" = i."currentStepOrder") AS "currentStepType",
         (SELECT sd.name FROM "WorkflowStepDef" sd
          WHERE sd."workflowId" = i."workflowId" AND sd."stepOrder" = i."currentStepOrder") AS "currentStepName",
         (SELECT sd."approverRole" FROM "WorkflowStepDef" sd
          WHERE sd."workflowId" = i."workflowId" AND sd."stepOrder" = i."currentStepOrder") AS "requiredRole"
       FROM "WorkflowInstance" i
       LEFT JOIN "WorkflowDef" w ON w.id = i."workflowId"
       WHERE i."organizationId" = $1 AND i.status = 'IN_PROGRESS'
       ORDER BY i."startedAt" DESC LIMIT 100`,
      [s.organizationId])
    return NextResponse.json({ inbox: res.rows, role: s.role, userId: s.userId })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}