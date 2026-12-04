'use client'
import { Loader2 } from 'lucide-react'
export default function LawLoading() {
  return (
    <div className="p-8 flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <Loader2 className="w-10 h-10 animate-spin text-slate-400 mx-auto mb-4" />
        <p className="text-sm text-neutral-500">Loading law firm module…</p>
      </div>
    </div>
  )
}