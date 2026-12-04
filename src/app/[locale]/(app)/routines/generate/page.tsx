import { GenerateRoutinePage } from "@/features/ai/components/generate-routine-page"
import { listAiModels } from "@/features/ai/lib/models"

export default function RoutinesGeneratePage() {
  return <GenerateRoutinePage models={listAiModels()} />
}
