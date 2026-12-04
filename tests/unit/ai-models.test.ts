import { afterEach, describe, expect, it, vi } from "vitest"

import {
  defaultAiModel,
  isAllowedAiModel,
  listAiModels,
} from "@/features/ai/lib/models"

afterEach(() => {
  vi.unstubAllEnvs()
})

function stubAiEnv({
  baseUrl = "https://api.deepseek.com",
  model = "deepseek-flash",
  models = "",
}: {
  baseUrl?: string
  model?: string
  models?: string
} = {}) {
  vi.stubEnv("AI_BASE_URL", baseUrl)
  vi.stubEnv("AI_MODEL", model)
  vi.stubEnv("AI_MODELS", models)
}

describe("listAiModels", () => {
  it("returns no models when the provider has no base URL", () => {
    stubAiEnv({ baseUrl: "", model: "deepseek-flash" })

    expect(listAiModels()).toEqual([])
    expect(defaultAiModel()).toBeNull()
    expect(isAllowedAiModel("deepseek-flash")).toBe(false)
  })

  it("uses AI_MODEL as the only option when AI_MODELS is unset", () => {
    stubAiEnv({ model: "deepseek-flash" })

    expect(listAiModels()).toEqual(["deepseek-flash"])
    expect(defaultAiModel()).toBe("deepseek-flash")
  })

  it("prepends AI_MODEL and de-duplicates the configured list", () => {
    stubAiEnv({
      model: "deepseek-flash",
      models: "deepseek-v4-pro, deepseek-flash, deepseek-v4-pro",
    })

    expect(listAiModels()).toEqual(["deepseek-flash", "deepseek-v4-pro"])
  })

  it("returns no models when AI_MODEL is unset", () => {
    stubAiEnv({ model: "", models: "deepseek-v4-pro,deepseek-flash" })

    expect(listAiModels()).toEqual([])
    expect(defaultAiModel()).toBeNull()
  })

  it("ignores blank entries and surrounding whitespace", () => {
    stubAiEnv({ models: " , deepseek-v4-pro ,, " })

    expect(listAiModels()).toEqual(["deepseek-flash", "deepseek-v4-pro"])
  })
})

describe("isAllowedAiModel", () => {
  it("accepts a configured model and trims the candidate", () => {
    stubAiEnv({ model: "deepseek-flash", models: "deepseek-v4-pro" })

    expect(isAllowedAiModel(" deepseek-v4-pro ")).toBe(true)
  })

  it("rejects a model outside the configured list", () => {
    stubAiEnv({ model: "deepseek-flash" })

    expect(isAllowedAiModel("gpt-4o-mini")).toBe(false)
  })

  it("rejects an empty candidate", () => {
    stubAiEnv({ model: "deepseek-flash" })

    expect(isAllowedAiModel("   ")).toBe(false)
  })
})
