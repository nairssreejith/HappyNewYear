import type { IncomingMessage, ServerResponse } from 'node:http';
import { serveProtectedMedia } from '../../../server/auth';

type QueryReq = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
};

function firstString(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && value.length > 0) return value[0];
  return undefined;
}

export default function handler(req: QueryReq, res: ServerResponse): void {
  let bucket = firstString(req.query?.bucket);
  let filename = firstString(req.query?.filename);

  if ((!bucket || !filename) && req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      const match = parsed.pathname.match(/^\/api\/media\/([^/]+)\/([^/]+)$/);
      if (match) {
        bucket = decodeURIComponent(match[1]);
        filename = decodeURIComponent(match[2]);
      }
    } catch {
      // Leave undefined so serveProtectedMedia responds safely with 404
    }
  }

  serveProtectedMedia(req, res, bucket, filename);
}
