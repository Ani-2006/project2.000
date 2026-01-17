
export interface SensorData {
  voltage: number;     // Volts
  current: number;     // Milliamps
  power: number;       // Watts
  energy: number;      // Watt-hours (calculated)
  timestamp: number;   // Epoch
}

export interface ChargingState {
  status: 'idle' | 'charging' | 'full' | 'error';
  efficiency: number;  // Percentage
  batteryLevel: number; // 0-100
  estimatedTimeToFull: number; // Minutes
}

export enum Tab {
  Dashboard = 'dashboard',
  Analytics = 'analytics',
  EspCode = 'esp-code',
  AiInsights = 'ai-insights'
}
