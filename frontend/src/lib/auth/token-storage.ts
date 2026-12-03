let accessToken: string | null = null;

const notifyTokenChange = (): void => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("noptrix:auth-token-changed"));
  }
};

export const tokenStorage = {
  get(): string | null {
    return accessToken;
  },

  set(token: string): void {
    const changed = accessToken !== token;
    accessToken = token;
    if (changed) notifyTokenChange();
  },

  clear(): void {
    const changed = accessToken !== null;
    accessToken = null;
    if (changed) notifyTokenChange();
  },
};
