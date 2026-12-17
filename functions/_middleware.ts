// Owner Kit: wraps every page the site serves so the owner's published changes are applied at the edge.
// _routes.json (written into dist/ by scripts/stage-public.sh) sends every address to this, so a mistyped URL gets the owner's words on the not-found page; static files are excluded there.
import { pagesMiddleware } from 'ownerkit/pages';
import config from '../ownerkit.config';

export const onRequest = pagesMiddleware(config);
