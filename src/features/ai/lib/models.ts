import "server-only"
import { readEnv } from "@/features/ai/lib/env"

function configuredModels(): string[] {
  const raw = readEnv("AI_MODELS")
  if (!raw) return []
  return raw
    .split(",")
    .map((model) => model.trim())
    .filter((model) => model.length > 0)
}

export function listAiModels(): string[] {
  const defaultModel = readEnv("AI_MODEL")
  if (!readEnv("AI_BASE_URL") || !defaultModel) return []

  const models: string[] = [defaultModel]

  for (const model of configuredModels()) {
    if (!models.includes(model)) models.push(model)
  }

  return models
}

export function defaultAiModel(): string | null {
  return listAiModels()[0] ?? null
}

export function isAllowedAiModel(model: string): boolean {
  const candidate = model.trim()
  return candidate.length > 0 && listAiModels().includes(candidate)
}
