interface LogEntry {
  user_id: string | null;
  endpoint: string;
  method: string;
  status: number;
  timestamp: string;
}

export function logRequest(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
}
