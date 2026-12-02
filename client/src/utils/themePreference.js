export const THEME_STORAGE_KEY = "doculens-theme";

export const loadThemePreference = (storage) => {
  try {
    const savedTheme = (storage ?? globalThis.localStorage).getItem(
      THEME_STORAGE_KEY,
    );
    return savedTheme === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

export const saveThemePreference = (theme, storage) => {
  try {
    (storage ?? globalThis.localStorage).setItem(
      THEME_STORAGE_KEY,
      theme === "dark" ? "dark" : "light",
    );
    return true;
  } catch {
    return false;
  }
};
