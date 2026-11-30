export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    // Read-only preview of invoices associated with the tenant.
    // Childcare-specific fee tables are a future expansion.
    let rows: any[] = []
    try {
      const res = await pool.query(
        `SELECT id, "invoiceNumber" AS "reference", "customerId", total, status, "createdAt"
         FROM "CustomerInvoice" WHERE "organizationId" = $1 ORDER BY "createdAt" DESC LIMIT 100`,
        [session.organizationId])
      rows = res.rows
    } catch {
      const res = await pool.query(
        `SELECT id, id AS "reference", "customerId", total, status, "createdAt"
         FROM "Invoice" WHERE "organizationId" = $1 ORDER BY "createdAt" DESC LIMIT 100`,
        [session.organizationId])
      rows = res.rows
    }
    const outstanding = rows.filter((r: any) => r.status !== 'PAID').reduce((s, r) => s + Number(r.total || 0), 0)
    return NextResponse.json({ invoices: rows, outstanding })
  } catch (e: any) {
    console.error('[fees GET]', e?.message)
    return NextResponse.json({ invoices: [], outstanding: 0 })
  }
}