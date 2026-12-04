import { contractJsonSchema } from "@/features/ai/lib/contract"
import type { AiJobInput } from "@/features/ai/lib/contract"
import {
  GYM_PROFILE_DESCRIPTIONS,
  allowedEquipmentForInput,
} from "@/features/ai/lib/gym-profile"

export const PROMPT_VERSION = "4"

export type PromptCatalogEntry = {
  sourceId: string
  name: string
  primaryMuscles: string[]
  secondaryMuscles?: string[]
  mechanic?: string | null
  force?: string | null
  level?: string | null
  category?: string | null
}

const GOAL_PRESCRIPTIONS: Record<AiJobInput["goal"], readonly string[]> = {
  build_muscle: [
    "- Hypertrophy: 3-4 sets of 6-12 reps, 60-90s rest; lead with compound lifts and add 1-2 isolation moves per muscle.",
  ],
  get_stronger: [
    "- Strength: 3-5 sets of 3-6 reps on the main lifts, 180-240s rest; prioritize compound barbell work and keep isolation minimal.",
  ],
  endurance: [
    "- Endurance: 2-3 sets of 12-20+ reps, 30-60s rest; add a conditioning finisher (interval, emom or amrap) to most days.",
  ],
  lose_weight: [
    "- Fat loss: 2-4 sets of 10-15 reps, 30-60s rest; compound emphasis plus one conditioning finisher per session.",
  ],
  general_fitness: [
    "- General fitness: 2-3 sets of 8-15 reps, 60-90s rest; cover every major movement pattern each week.",
  ],
}

const EXPERIENCE_GUIDANCE: Record<AiJobInput["experience"], string> = {
  beginner:
    "- Beginner: keep it simple — 2-3 sets, 3-6 exercises a day, prefer bodyweight, machine and dumbbell variations.",
  intermediate:
    "- Intermediate: 3-4 sets, add barbell and cable variations and more exercise variety.",
  advanced:
    "- Advanced: 3-5 sets with more volume; intensity techniques (drop sets, rest-pause) are welcome within the schema.",
}

function locationLine(input: AiJobInput): string {
  if (input.location === "gym") {
    return `- Training place: gym. Equipment level: ${GYM_PROFILE_DESCRIPTIONS[input.gymProfile]}`
  }
  const equipment =
    input.equipment.length > 0 ? input.equipment.join(", ") : "bodyweight only"
  return `- Training place: home or park. Available equipment: ${equipment}. Bodyweight is always available.`
}

function goalPrescription(input: AiJobInput): string[] {
  return [
    ...GOAL_PRESCRIPTIONS[input.goal],
    EXPERIENCE_GUIDANCE[input.experience],
  ]
}

function orDash(value: string | null | undefined): string {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : "-"
}

function catalogLine(entry: PromptCatalogEntry): string {
  const primary = entry.primaryMuscles.join(", ") || "-"
  const secondary = (entry.secondaryMuscles ?? []).join(", ")
  const secondaryPart = secondary.length > 0 ? `; secondary: ${secondary}` : ""
  return `- ${entry.sourceId} — ${entry.name} | ${orDash(entry.mechanic)} | ${orDash(entry.force)} | ${orDash(entry.level)} | ${orDash(entry.category)} | primary: ${primary}${secondaryPart}`
}

export function buildPrompt(
  input: AiJobInput,
  catalog: PromptCatalogEntry[],
  historySummary?: string,
): string {
  const catalogLines =
    catalog.length > 0
      ? catalog.map(catalogLine).join("\n")
      : "- (no catalog entries available; set sourceId to null and provide a name)"

  const allowedEquipment = [...allowedEquipmentForInput(input)].join(", ")

  const lines = [
    "You are an expert strength and conditioning coach. Design a safe, balanced weekly training plan for the athlete below and return it as a single JSON object.",
    "",
    "Athlete profile:",
    `- Goal: ${input.goal}`,
    `- Experience: ${input.experience}`,
    locationLine(input),
    `- Available equipment: ${allowedEquipment}`,
    `- Days per week: ${input.daysPerWeek}`,
    `- Focus: ${input.focus?.trim() || "none"}`,
    "",
    "Programming rules (apply in priority order):",
    "- Order exercises within a day from most to least demanding: compound lifts (squat, hinge, press, row) first, isolation and arm work last.",
    "- Balance the week: cover squat, hinge, horizontal push, horizontal pull, vertical push, vertical pull, and core/carry. Do not stack the same muscle group back-to-back within a day.",
    "- Prefer compound exercises over isolation for efficiency; add isolation only to bring up a specific muscle.",
    "- Match difficulty to experience: beginners get stable, machine- or dumbbell-friendly movements; advanced lifters may use barbell and specialty variations.",
    "- Spread training days across the week with rest between sessions that repeat the same muscles; assign weekdays in ascending order (e.g. 0, 2, 4 for 3 days).",
    "- Use the focus as a priority: add one extra exercise or set for it without dropping a major movement pattern.",
    "",
    "Goal and experience prescription:",
    ...goalPrescription(input),
    "",
    "Volume, load and timer rules:",
    "- Keep each day to 3-6 exercises; sets is 1-10, restSeconds is 0-3600, reps is a string like '8-10' or '30s'.",
    "- timerType is 'none' for normal set/rep work; use 'interval', 'emom' or 'amrap' only for conditioning finishers, and set workSeconds and rounds when you do.",
    "- Set targetWeightKg to null for every exercise. Loads are assigned later from training history; never invent a weight.",
    "",
    "Output contract:",
    "JSON only, no prose, no markdown, no code fences. Respond with a single JSON object that matches this schema exactly:",
    JSON.stringify(contractJsonSchema),
    "",
    "Rules:",
    `- Include exactly ${input.daysPerWeek} day object(s) in "days".`,
    '- "weekday" is an integer from 0 (Monday) through 6 (Sunday); no two days may share a weekday.',
    '- Give each day a short "label" describing its split, e.g. "Push", "Lower A" or "Full Body A".',
    "- Only use sourceId values that appear in the allowed catalog. Never prescribe equipment that is not available.",
    "- If the routine needs a movement the catalog does not cover, set sourceId to null, provide a descriptive name, and include 2-4 short instruction steps.",
    "- Include instructions only for custom exercises (sourceId null); omit them for catalog exercises.",
    "- Keep instructions concise, one step per string: setup, execution, and one technique cue.",
    "",
    "The catalog below is already limited to exercises that fit the training place and equipment.",
    "Allowed catalog — each line: sourceId — name | mechanic | force | level | category | primary muscles; secondary muscles.",
    catalogLines,
    "",
    `Use temperature 0 and stay deterministic: the same input must produce the same plan. promptVersion=${PROMPT_VERSION}.`,
  ]

  if (historySummary && historySummary.trim().length > 0) {
    lines.push(
      "",
      "Recent training (exercise: weight × reps, date):",
      historySummary.trim(),
      "Use this to match the athlete's current level and choose appropriate variations. Do not set targetWeightKg from it; the personalization step assigns loads.",
    )
  }

  return lines.join("\n")
}
