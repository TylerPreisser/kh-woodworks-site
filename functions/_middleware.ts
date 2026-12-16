// Owner Kit: wraps every page the site serves so the owner's published changes are applied at the edge.
// _routes.json (written into dist/ by scripts/stage-public.sh) limits this to the five pages, /admin and /_ok.
import { pagesMiddleware } from 'ownerkit/pages';
import config from '../ownerkit.config';

export const onRequest = pagesMiddleware(config);
