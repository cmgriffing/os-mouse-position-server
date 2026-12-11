import type { IncomingMessage, ServerResponse } from 'node:http'
export function serveOverlay(req: IncomingMessage, res: ServerResponse): Promise<void>
