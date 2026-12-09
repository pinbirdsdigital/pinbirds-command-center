from pathlib import Path
import shutil

APP = Path("src/App.jsx")
if not APP.exists():
    raise SystemExit(
        "Run this script from your pinbirds-command-center project root. "
        "Missing: src/App.jsx"
    )

source = APP.read_text(encoding="utf-8")
start_marker = "async function callCommandCenter(action, payload = {}) {"
end_marker = "\nasync function syncHubSpotActivities("

start = source.find(start_marker)
if start < 0:
    raise SystemExit("Could not find callCommandCenter() in src/App.jsx. No files changed.")

end = source.find(end_marker, start)
if end < 0:
    raise SystemExit("Could not find the end of callCommandCenter(). No files changed.")

replacement = r'''async function callCommandCenter(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke("hubspot-companies", {
    body: { action, ...payload },
  });

  if (error) {
    let backendMessage = "";
    const status = error.context?.status;

    // Supabase FunctionsHttpError stores the Edge Function's JSON response
    // in error.context. Reading it reveals the function's actual error
    // instead of the generic "non-2xx status code" message.
    if (typeof error.context?.json === "function") {
      try {
        const details = await error.context.json();
        backendMessage =
          details?.error ||
          details?.message ||
          details?.msg ||
          (details ? JSON.stringify(details) : "");
      } catch (_) {
        // The response may not contain JSON; fall back to the SDK message.
      }
    }

    const statusLabel = status ? ` (HTTP ${status})` : "";
    const detail = backendMessage || error.message || `Unable to run ${action}.`;
    throw new Error(`${action}: ${detail}${statusLabel}`);
  }

  if (!data?.success) {
    throw new Error(data?.error || `${action} failed.`);
  }

  return data;
}'''

updated = source[:start] + replacement + source[end:]

backup = APP.with_suffix(APP.suffix + ".before-edge-error-diagnostics.bak")
if not backup.exists():
    shutil.copy2(APP, backup)

APP.write_text(updated, encoding="utf-8")
print("Updated callCommandCenter() to show the actual Edge Function response.")
print(f"Backup created: {backup}")
print("This is a frontend diagnostics change only; it does not change API tokens or backend behavior.")
