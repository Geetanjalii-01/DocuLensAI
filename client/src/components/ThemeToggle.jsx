import { FiMoon, FiSun } from "react-icons/fi";
import { useTheme } from "../context/useTheme.js";

function ThemeToggle({ className = "", showLabel = false }) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "light" ? "dark" : "light";
  const Icon = theme === "light" ? FiMoon : FiSun;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === "dark"}
      title={`Switch to ${nextTheme} mode`}
      className={`dl-icon-control inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl transition-colors ${className}`}
    >
      <Icon aria-hidden="true" className="shrink-0 text-base" />
      {showLabel && (
        <span className="text-sm font-medium">
          {nextTheme === "dark" ? "Dark mode" : "Light mode"}
        </span>
      )}
    </button>
  );
}

export default ThemeToggle;
