import assert from "node:assert/strict";
import test from "node:test";
import {
  loadThemePreference,
  saveThemePreference,
  THEME_STORAGE_KEY,
} from "../src/utils/themePreference.js";

test("loads a saved dark theme and defaults invalid values to light", () => {
  const storage = {
    getItem: () => "dark",
  };
  assert.equal(loadThemePreference(storage), "dark");
  assert.equal(loadThemePreference({ getItem: () => "system" }), "light");
});

test("uses light mode when no preference is saved or storage is unavailable", () => {
  assert.equal(loadThemePreference({ getItem: () => null }), "light");
  assert.equal(
    loadThemePreference({
      getItem() {
        throw new Error("Storage is blocked");
      },
    }),
    "light",
  );
});

test("persists the selected theme under the DocuLens preference key", () => {
  let saved;
  const storage = {
    setItem(key, value) {
      saved = [key, value];
    },
  };

  assert.equal(saveThemePreference("dark", storage), true);
  assert.deepEqual(saved, [THEME_STORAGE_KEY, "dark"]);
});

test("reports when the browser cannot persist a theme preference", () => {
  const storage = {
    setItem() {
      throw new Error("Storage is blocked");
    },
  };

  assert.equal(saveThemePreference("light", storage), false);
});
