export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT id, name, "createdAt" FROM "Category"
       WHERE "organizationId" = $1 ORDER BY name ASC LIMIT 500`, [session.organizationId])
    return NextResponse.json({ categories: res.rows })
  } catch (e: any) {
    console.error('[ecom categories]', e?.message)
    return NextResponse.json({ categories: [] })
  }
}