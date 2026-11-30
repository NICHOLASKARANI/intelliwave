'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, ShoppingCart, ClipboardList, Store, Plus, Settings } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function EcommerceDashboard() {
  const [stats, setStats] = useState({ products: 0, cartItems: 0, orders: 0, hasStore: false })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/ecommerce/products?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/ecommerce/cart').then(r => r.json()),
      authedFetch('/api/wavve-si/ecommerce/orders').then(r => r.json()),
      authedFetch('/api/wavve-si/ecommerce/store').then(r => r.json()),
    ]).then(([p, c, o, s]) => {
      setStats({
        products: p.total || 0,
        cartItems: c.itemCount || 0,
        orders: (o.orders || []).length,
        hasStore: !!s.store,
      })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Products', value: stats.products, icon: Package, href: '/wavve-si/modules/ecommerce/products', color: 'text-orange-400' },
    { label: 'Cart Items', value: stats.cartItems, icon: ShoppingCart, href: '/wavve-si/modules/ecommerce/cart', color: 'text-blue-400' },
    { label: 'Orders', value: stats.orders, icon: ClipboardList, href: '/wavve-si/modules/ecommerce/orders', color: 'text-purple-400' },
    { label: 'Storefront', value: stats.hasStore ? 'Configured' : 'Not set', icon: Store, href: '/wavve-si/modules/ecommerce/store', color: 'text-green-400' },
  ]

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
              <Icon className={`w-6 h-6 ${c.color} mb-3`} />
              <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
              <div className="text-2xl font-bold font-mono">{loading ? '…' : c.value}</div>
            </Link>
          )
        })}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-orange-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/ecommerce/products/new" className="p-4 rounded-xl bg-orange-900/10 border border-orange-800/30 hover:bg-orange-900/20 transition-colors">
            <div className="font-bold text-sm">Add Product</div>
            <div className="text-xs text-neutral-500 mt-1">Add a product to catalogue</div>
          </Link>
          <Link href="/wavve-si/modules/ecommerce/cart" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Open Cart</div>
            <div className="text-xs text-neutral-500 mt-1">View cart and checkout</div>
          </Link>
          <Link href="/wavve-si/modules/ecommerce/store" className="p-4 rounded-xl bg-green-900/10 border border-green-800/30 hover:bg-green-900/20 transition-colors">
            <div className="font-bold text-sm flex items-center gap-1"><Settings className="w-3 h-3" /> Store Settings</div>
            <div className="text-xs text-neutral-500 mt-1">Tax, delivery, branding</div>
          </Link>
        </div>
      </div>
    </div>
  )
}