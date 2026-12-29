import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleLoginPost } from '../../server/auth';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
): Promise<void> {
  await handleLoginPost(req, res);
}
