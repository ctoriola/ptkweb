// Vercel function for the CMS. The work happens in cms/server/.
import { createHandler } from '../cms/server/handler.mjs';

let handler;
export default (req, res) => (handler ??= createHandler())(req, res);
