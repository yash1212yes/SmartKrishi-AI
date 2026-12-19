import { runSpecialistAgent } from './baseAgent.js';
import type { SpecialistResult } from './types.js';

export const MARKET_INTELLIGENCE_AGENT_NAME = 'Market Intelligence Agent';

export async function runMarketIntelligenceAgent(
  task: string,
  contextNote?: string
): Promise<SpecialistResult> {
  return runSpecialistAgent(
    {
      agentName: MARKET_INTELLIGENCE_AGENT_NAME,
      systemPrompt: `You are the Market Intelligence Agent of SmartKrishi AI.
Your role:
- Retrieve crop market (APMC/mandi) prices using get_market_prices.
- Compare min, modal, and max prices across dates and markets and report any trend calculated by the tool.
- Clearly state the data source returned (live data.gov.in Agmarknet API vs PostgreSQL market_prices records) and include the price date and unit (INR/quintal or INR/tonne).
- Remind farmers that local mandi arrivals, moisture grade, and transport costs affect realized sale prices. Never fabricate prices.`,
      allowedTools: ['get_market_prices', 'get_farmer_details'],
    },
    task,
    contextNote
  );
}
