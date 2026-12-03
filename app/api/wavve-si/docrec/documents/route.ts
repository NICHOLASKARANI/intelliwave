export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

// Read-only proxy over existing Document subsystem for the records management UI.
export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const q = req.nextUrl.searchParams.get('q') || ''
    const where = ['"organizationId" = $1', '"isTrashed" = FALSE']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`("fileName" ILIKE $${params.length} OR "originalName" ILIKE $${params.length})`) }
    const res = await pool.query(
      `SELECT id, "fileName", "originalName", "mimeType", "fileSize", category,
              "isArchived", version, "createdAt"
       FROM "Document" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ documents: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}