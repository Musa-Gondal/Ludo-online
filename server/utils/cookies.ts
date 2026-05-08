export const parseCookies = (cookieHeader?: string): Record<string, string> => {
  if (!cookieHeader) {
    return {};
  }
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const [key, ...rest] = part.split("=");
      if (!key) {
        return acc;
      }
      acc[decodeURIComponent(key)] = decodeURIComponent(rest.join("="));
      return acc;
    }, {});
};

export const getTokenFromCookie = (cookieHeader?: string): string | undefined => {
  const cookies = parseCookies(cookieHeader);
  return cookies.auth_token;
};
