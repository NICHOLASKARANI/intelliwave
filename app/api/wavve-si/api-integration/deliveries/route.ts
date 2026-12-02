export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const subscriptionId = req.nextUrl.searchParams.get('subscriptionId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (subscriptionId) { params.push(subscriptionId); where.push(`"subscriptionId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "WebhookDelivery" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 200`, params)
  return NextResponse.json({ deliveries: r.rows })
}