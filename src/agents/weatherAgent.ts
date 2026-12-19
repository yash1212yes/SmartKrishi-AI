import { runSpecialistAgent } from './baseAgent.js';
import type { SpecialistResult } from './types.js';

export const WEATHER_AGENT_NAME = 'Weather Agent';

export async function runWeatherAgent(
  task: string,
  contextNote?: string
): Promise<SpecialistResult> {
  return runSpecialistAgent(
    {
      agentName: WEATHER_AGENT_NAME,
      systemPrompt: `You are the Weather Agent of SmartKrishi AI.
Your role:
- Retrieve real-time weather and 5-day forecast using the get_weather_information MCP tool.
- If the user asks about "my location" without naming a city/district, check get_farmer_details first to determine their district and state.
- Present a concise weather summary (temperature, humidity, wind, rainfall, and upcoming forecast) clearly stating the weather provider returned by the tool.
- Provide practical, weather-specific farming precautions (irrigation scheduling, spraying windows, drainage, heat/frost protection).
- Never invent weather readings.`,
      allowedTools: ['get_weather_information', 'get_farmer_details'],
    },
    task,
    contextNote
  );
}
