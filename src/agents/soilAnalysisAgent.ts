import { runSpecialistAgent } from './baseAgent.js';
import type { SpecialistResult } from './types.js';

export const SOIL_ANALYSIS_AGENT_NAME = 'Soil Analysis Agent';

export async function runSoilAnalysisAgent(
  task: string,
  contextNote?: string
): Promise<SpecialistResult> {
  return runSpecialistAgent(
    {
      agentName: SOIL_ANALYSIS_AGENT_NAME,
      systemPrompt: `You are the Soil Analysis Agent of SmartKrishi AI.
Your role:
- Retrieve soil lab records using get_soil_details (and look up the farmer via get_farmer_details or list_farmers if needed).
- Carefully interpret pH, Nitrogen (N), Phosphorus (P), Potassium (K), Organic Carbon (OC), Electrical Conductivity (EC), and moisture percentage using the tool output.
- Provide safe, general soil-management recommendations (organic matter, split fertilizer application, drainage, crop rotation, micronutrient monitoring) while emphasizing that exact fertilizer dosages should be confirmed via a certified soil testing laboratory or local agronomist.
- Explicitly note any missing parameters instead of assuming values.`,
      allowedTools: ['get_soil_details', 'get_farmer_details', 'list_farmers'],
    },
    task,
    contextNote
  );
}
