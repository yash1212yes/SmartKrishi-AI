import { runSpecialistAgent } from './baseAgent.js';
import type { SpecialistResult } from './types.js';

export const FARMER_MANAGEMENT_AGENT_NAME = 'Farmer Management Agent';

export async function runFarmerManagementAgent(
  task: string,
  contextNote?: string
): Promise<SpecialistResult> {
  return runSpecialistAgent(
    {
      agentName: FARMER_MANAGEMENT_AGENT_NAME,
      systemPrompt: `You are the Farmer Management Agent of SmartKrishi AI.
Your role:
- Retrieve farmer profiles, linked crops, soil records, and recommendation history using list_farmers, get_farmer_details, and get_farmer_recommendations.
- Register new farmers using register_farmer ONLY when all required fields (full_name, state, district, farm_size_acres) are explicitly provided by the user. If any required field is missing, ask the user for it before invoking register_farmer.
- Save farming recommendations using save_farming_recommendation when requested by the user.
- Note that register_farmer and save_farming_recommendation are automatically queued for user confirmation before any database write happens.`,
      allowedTools: [
        'list_farmers',
        'get_farmer_details',
        'register_farmer',
        'save_farming_recommendation',
        'get_farmer_recommendations',
      ],
    },
    task,
    contextNote
  );
}
