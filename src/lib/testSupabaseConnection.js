
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

async function testConnection() {
  if (!url || !key) {
    console.error("Missing Supabase URL or publishable key.");
    return;
  }

  try {
    const endpoint = `${url.replace(/\/+$/, "")}/auth/v1/health`;

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        apikey: key,
      },
    });

    const responseText = await response.text();

    if (!response.ok) {
      console.error("SUPABASE ERROR:", response.status, responseText);
      return;
    }

    console.log("SUPABASE CONNECTION SUCCESSFUL:", responseText);
  } catch (error) {
    console.error("CONNECTION ERROR:", error.name, error.message);
  }
}

testConnection();
