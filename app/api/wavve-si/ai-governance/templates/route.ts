export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/wavecore/auth'
const TEMPLATES = [
  { code: 'LLM_CARD', name: 'LLM Model Card', modelType: 'LLM', provider: 'INTERNAL', riskLevel: 'MEDIUM',
    description: 'Large language model card with bias, safety, hallucination evals',
    evals: [{ name: 'Bias — Gender', evalType: 'FAIRNESS', metric: 'score', threshold: 0.85 }, { name: 'Safety — Harmful', evalType: 'SAFETY', metric: 'score', threshold: 0.95 }] },
  { code: 'VISION_CARD', name: 'Vision Model Card', modelType: 'VISION', provider: 'INTERNAL', riskLevel: 'MEDIUM',
    description: 'Vision model with accuracy, robustness, and bias evals',
    evals: [{ name: 'Top-1 Accuracy', evalType: 'ACCURACY', metric: 'accuracy', threshold: 0.9 }, { name: 'Robustness', evalType: 'ROBUSTNESS', metric: 'score', threshold: 0.8 }] },
  { code: 'RECO_CARD', name: 'Recommendation Model Card', modelType: 'RECOMMENDATION', provider: 'INTERNAL', riskLevel: 'MEDIUM',
    description: 'Recommender with CTR, precision, diversity evals',
    evals: [{ name: 'Precision@10', evalType: 'ACCURACY', metric: 'precision', threshold: 0.7 }] },
  { code: 'CLASSIFICATION_CARD', name: 'Classification Model Card', modelType: 'CLASSIFICATION', provider: 'INTERNAL', riskLevel: 'LOW',
    description: 'Classifier with F1, recall, fairness evals',
    evals: [{ name: 'F1', evalType: 'ACCURACY', metric: 'f1', threshold: 0.85 }] },
]
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ templates: TEMPLATES })
}