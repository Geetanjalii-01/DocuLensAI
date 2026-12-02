import { useEffect, useState } from "react";
import {
  loadThemePreference,
  saveThemePreference,
} from "../utils/themePreference.js";
import ThemeContext from "./themeContext.js";

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(loadThemePreference);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute(
        "content",
        theme === "dark" ? "#11101A" : "#F8F7F4",
      );
    }

    if (!saveThemePreference(theme)) {
      console.warn("Theme preference could not be saved in this browser.");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export default ThemeProvider;
