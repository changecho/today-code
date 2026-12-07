import { analyze, personalize } from './agents/run.ts';
import { createApp } from './routes.ts';
import { getStore } from './store.ts';

export default createApp({ store: getStore(), analyze, personalize });
