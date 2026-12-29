import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleSessionGet } from '../../server/auth';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  handleSessionGet(req, res);
}
