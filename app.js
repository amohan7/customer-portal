const INTEGRATION_ENDPOINT = "http://localhost:8100/api/submit-customer";

const form = document.getElementById("customer-form");
const submitBtn = document.getElementById("submit-btn");
const resultBox = document.getElementById("result-box");

function showError(message) {
  resultBox.hidden = false;
  resultBox.className = "status error";
  resultBox.replaceChildren();

  const heading = document.createElement("strong");
  heading.textContent = "Submission Error";
  const body = document.createElement("p");
  body.style.margin = "0.4rem 0 0";
  body.textContent = message;

  resultBox.append(heading, body);
}

function showSuccess(data) {
  resultBox.hidden = false;
  resultBox.className = "status success";
  resultBox.replaceChildren();

  const heading = document.createElement("strong");
  heading.textContent = "Customer Submitted Successfully";

  const list = document.createElement("dl");
  const rows = [
    ["Customer ID", data.customer?.customer_id ?? "N/A"],
    ["Correlation ID", data.correlation_id ?? "N/A"],
    [
      "Loyalty Routing Status",
      data.has_loyalty
        ? `Routed to Loyalty App (${data.loyalty?.loyalty_id} - ${data.loyalty?.loyalty_tier})`
        : "Skipped (no loyalty details provided)",
    ],
  ];

  for (const [label, value] of rows) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = String(value);
    list.append(dt, dd);
  }

  resultBox.append(heading, list);
}

function formatApiError(errorData, statusCode) {
  if (!errorData) {
    return `Request failed with status ${statusCode}.`;
  }
  if (Array.isArray(errorData.detail)) {
    return errorData.detail
      .map((item) => {
        const loc = Array.isArray(item.loc) ? item.loc.slice(1).join(".") : "field";
        return `${loc ? `${loc}: ` : ""}${item.msg}`;
      })
      .join(" | ");
  }
  if (typeof errorData.detail === "object" && errorData.detail !== null) {
    return errorData.detail.error || JSON.stringify(errorData.detail);
  }
  return String(errorData.detail || `Request failed with status ${statusCode}.`);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const firstName = form.first_name.value.trim();
  const lastName = form.last_name.value.trim();
  const email = form.email.value.trim();
  const phone = form.phone.value.trim();
  const loyaltyId = form.loyalty_id.value.trim();
  const loyaltyTier = form.loyalty_tier.value.trim();

  if (!firstName || !lastName || !email || !phone) {
    showError("Please fill in all required fields (First Name, Last Name, Email Address, and Phone Number).");
    return;
  }

  const payload = {
    first_name: firstName,
    last_name: lastName,
    email,
    phone,
    loyalty_id: loyaltyId || null,
    loyalty_tier: loyaltyTier || null,
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";

  try {
    const response = await fetch(INTEGRATION_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      showError(formatApiError(data, response.status));
      return;
    }

    showSuccess(data);
    form.reset();
  } catch (err) {
    showError(`Network error contacting Integration App: ${err.message}`);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit Customer";
  }
});
