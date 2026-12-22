/**
 * Development entry point: API and worker in one process, so a single
 * TypeScript watcher is enough. In production they run separately.
 */
import './main';
import './worker';
