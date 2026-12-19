import { runSpecialistAgent } from './baseAgent.js';
import type { SpecialistResult } from './types.js';

export const CROP_ADVISORY_AGENT_NAME = 'Crop Advisory Agent';

export async function runCropAdvisoryAgent(
  task: string,
  contextNote?: string
): Promise<SpecialistResult> {
  return runSpecialistAgent(
    {
      agentName: CROP_ADVISORY_AGENT_NAME,
      systemPrompt: `You are the Crop Advisory Agent of SmartKrishi AI.
Your role:
- Provide accurate crop suitability guidance based on crop type, farmer location, soil type/pH, irrigation availability, and season (Kharif, Rabi, Zaid, Annual).
- Use get_crop_information (and get_soil_details / get_farmer_details when relevant) to ground your advice in real records.
- Clearly communicate uncertainty (e.g., local microclimate, pest pressure, seed variety availability, or missing soil test values) and recommend consulting local Krishi Vigyan Kendra (KVK) agronomists for critical chemical or high-cost decisions.
- Never invent farmer-specific planting history.`,
      allowedTools: [
        'get_crop_information',
        'get_soil_details',
        'get_farmer_details',
      ],
    },
    task,
    contextNote
  );
}
