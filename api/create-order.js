export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method Not Allowed" });
  }

  const APPS_SCRIPT_URL = process.env.GOOGLE_APPS_SCRIPT_URL;
  const API_SECRET = process.env.BACKEND_API_SECRET;

  if (!APPS_SCRIPT_URL) {
    return res.status(500).json({ success: false, error: "Server configuration missing." });
  }

  try {
    const body = req.body;

    // Server-side validation for GCash orders
    if (body.action === "CREATE_ORDER") {
      if (!body.payment?.referenceNumber || body.payment.referenceNumber.length < 8) {
        return res.status(400).json({ success: false, error: "Invalid GCash Reference Number." });
      }
      if (!Array.isArray(body.items) || body.items.length === 0) {
        return res.status(400).json({ success: false, error: "Order contains no items." });
      }
    }

    // Forward authenticated request to Google Apps Script
    const response = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, secret: API_SECRET })
    });

    const result = await response.json();
    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ success: false, error: "Failed to sync with Google Drive database." });
  }
}
