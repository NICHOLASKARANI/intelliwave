'use client'
import { AlertTriangle, RefreshCw } from 'lucide-react'
export default function ConstructionError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="p-8 max-w-xl mx-auto text-center">
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="w-8 h-8 text-red-400" />
      </div>
      <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
      <p className="text-sm text-neutral-500 mb-6">{error.message || 'An unexpected error occurred in the construction module'}</p>
      <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-sm inline-flex items-center gap-2">
        <RefreshCw className="w-4 h-4" /> Try again
      </button>
    </div>
  )
}