export interface BootSyncState {
  initialContentSynced: boolean;
  loading: boolean;
  loadError: string;
}

export interface BootRenderState extends BootSyncState {
  hasContent: boolean;
}

export function shouldShowBootLoader(state: BootSyncState): boolean {
  if (state.loading) return true;
  return !state.initialContentSynced && !state.loadError;
}

export function shouldRenderSiteContent(state: BootRenderState): boolean {
  return Boolean(
    state.hasContent &&
      state.initialContentSynced &&
      !state.loading &&
      !state.loadError
  );
}

export function shouldPreferApiFallbackOnUnseededFirestore(
  isSeeded: boolean
): boolean {
  return !isSeeded;
}

export function resolveBootStatusLabel(params: {
  loading: boolean;
  isRetrying?: boolean;
}): string {
  if (params.isRetrying || params.loading) {
    return 'Memuat ulang konten terbaru...';
  }
  return 'Menyiapkan tampilan terbaru...';
}
