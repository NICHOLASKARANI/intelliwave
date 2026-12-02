export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'
const TEMPLATES = [
  { code: 'PAYSTACK', name: 'Paystack', baseUrl: 'https://api.paystack.co', authType: 'BEARER', category: 'PAYMENTS',
    description: 'Paystack payments for cards, banks, and mobile money',
    endpoints: [{ method: 'POST', path: '/transaction/initialize' }, { method: 'GET', path: '/transaction/verify/:reference' }] },
  { code: 'MPESA_DARAJA', name: 'M-Pesa Daraja', baseUrl: 'https://sandbox.safaricom.co.ke', authType: 'OAUTH2', category: 'PAYMENTS',
    description: 'Safaricom M-Pesa STK push, C2B, B2C via Daraja',
    endpoints: [{ method: 'POST', path: '/mpesa/stkpush/v1/processrequest' }, { method: 'GET', path: '/mpesa/stkpushquery/v1/query' }] },
  { code: 'AT_SMS', name: "Africa's Talking SMS", baseUrl: 'https://api.africastalking.com', authType: 'API_KEY', category: 'SMS',
    description: 'Bulk SMS across Africa with delivery reports',
    endpoints: [{ method: 'POST', path: '/version1/messaging' }] },
  { code: 'GOOGLE_MAPS', name: 'Google Maps', baseUrl: 'https://maps.googleapis.com', authType: 'API_KEY', category: 'MAPS',
    description: 'Geocoding, directions, and places',
    endpoints: [{ method: 'GET', path: '/maps/api/geocode/json' }, { method: 'GET', path: '/maps/api/directions/json' }] },
]
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}