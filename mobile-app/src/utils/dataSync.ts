export type DataSyncScope =
  | 'jobs'
  | 'applications'
  | 'saved'
  | 'profile'
  | 'notifications'
  | 'tests'
  | 'all';

type ListenerEntry = {
  scopes: Set<DataSyncScope>;
  callback: () => void;
};

const listeners = new Set<ListenerEntry>();

export function emitDataSync(...scopes: DataSyncScope[]): void {
  const emitted = new Set<DataSyncScope>(scopes.length > 0 ? scopes : ['all']);
  const emitAll = emitted.has('all');

  for (const entry of listeners) {
    if (emitAll || entry.scopes.has('all')) {
      entry.callback();
      continue;
    }
    for (const scope of emitted) {
      if (entry.scopes.has(scope)) {
        entry.callback();
        break;
      }
    }
  }
}

export function subscribeDataSync(
  scopes: DataSyncScope[],
  callback: () => void
): () => void {
  const entry: ListenerEntry = {
    scopes: new Set(scopes.length > 0 ? scopes : ['all']),
    callback,
  };
  listeners.add(entry);
  return () => {
    listeners.delete(entry);
  };
}
