/** Browser-only in-memory token storage for preview; native keeps using SecureStore. */
let accessCache: string | null = null;
let refreshCache: string | null = null;

export const tokenStorage = {
  async load(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
    return { accessToken: accessCache, refreshToken: refreshCache };
  },
  getAccessToken: () => accessCache,
  getRefreshToken: async () => refreshCache,
  async save(accessToken: string, refreshToken: string) {
    accessCache = accessToken;
    refreshCache = refreshToken;
  },
  async clear() {
    accessCache = null;
    refreshCache = null;
  },
};
