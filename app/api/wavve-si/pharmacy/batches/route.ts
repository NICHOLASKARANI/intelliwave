export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT b.*, p.name AS "productName", p.sku
       FROM "Batch" b
       LEFT JOIN "Product" p ON p.id = b."productId"
       WHERE b."organizationId" = $1
       ORDER BY b."expiryDate" ASC NULLS LAST LIMIT 200`,
      [session.organizationId])
    return NextResponse.json({ batches: res.rows })
  } catch (error: any) {
    // Batch table might use different schema — fall back gracefully
    return NextResponse.json({ batches: [], warning: 'Batch table not accessible: ' + error?.message })
  }
}