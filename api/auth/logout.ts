import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleLogoutPost } from '../../server/auth';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  handleLogoutPost(req, res);
}
