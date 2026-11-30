export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const SYSTEM_TEMPLATES = [
  {
    name: 'Leave Request', category: 'HR', description: 'Employee submits leave, manager approves',
    definition: {
      steps: [
        { stepType: 'FORM', name: 'Leave Details', config: { fields: ['startDate', 'endDate', 'reason'] } },
        { stepType: 'APPROVAL', name: 'Manager Approval', approverRole: 'MANAGER' },
        { stepType: 'NOTIFICATION', name: 'Notify HR', config: { channel: 'email', to: 'hr' } },
      ],
    },
  },
  {
    name: 'Expense Claim', category: 'FINANCE', description: 'Employee submits expense, finance approves',
    definition: {
      steps: [
        { stepType: 'FORM', name: 'Expense Details', config: { fields: ['amount', 'category', 'receipt'] } },
        { stepType: 'APPROVAL', name: 'Manager Approval', approverRole: 'MANAGER' },
        { stepType: 'APPROVAL', name: 'Finance Approval', approverRole: 'FINANCE' },
      ],
    },
  },
  {
    name: 'Purchase Order Approval', category: 'PROCUREMENT', description: 'PO requires multi-level approval',
    definition: {
      steps: [
        { stepType: 'FORM', name: 'PO Details', config: { fields: ['supplier', 'items', 'total'] } },
        { stepType: 'APPROVAL', name: 'Procurement Approval', approverRole: 'PROCUREMENT' },
        { stepType: 'APPROVAL', name: 'Finance Approval', approverRole: 'FINANCE' },
        { stepType: 'NOTIFICATION', name: 'Notify Supplier', config: { channel: 'webhook' } },
      ],
    },
  },
]

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const custom = await pool.query(
      `SELECT * FROM "WorkflowTemplate" WHERE "organizationId" = $1 ORDER BY "createdAt" DESC`,
      [s.organizationId])
    return NextResponse.json({ systemTemplates: SYSTEM_TEMPLATES, customTemplates: custom.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, category, description, definition } = body || {}
    if (!name || !definition) return NextResponse.json({ error: 'name and definition required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "WorkflowTemplate"
       (id, "organizationId", name, description, category, definition, "isSystem", "createdAt")
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,false,NOW()) RETURNING *`,
      [id, s.organizationId, name, description || null, category || 'GENERAL', JSON.stringify(definition)])
    return NextResponse.json({ template: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}