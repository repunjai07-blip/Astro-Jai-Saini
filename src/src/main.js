import "./styles.css";

const SUPABASE_URL = "https://kgiauiiotremwtonhlwz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable__HmXXmJ4y0TfTiMrRsJFvg_AerT28tv";
const TABLE_NAME = "consultation_requests";
const WHATSAPP_NUMBER = "916395161551";
const REQUEST_TIMEOUT_MS = 12000;

const form = document.querySelector("#leadForm");
const statusMessage = document.querySelector("#formStatus");
const whatsappLink = document.querySelector("#whatsappLink");

const hasSupabaseConfig =
  SUPABASE_URL.startsWith("https://") &&
  SUPABASE_ANON_KEY !== "ADD_SUPABASE_ANON_KEY_HERE";

function setStatus(message, type, actionLink) {
  statusMessage.textContent = message;
  statusMessage.dataset.type = type;

  if (!actionLink) {
    return;
  }

  const separator = document.createTextNode(" ");
  const link = document.createElement("a");
  link.href = actionLink.href;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = actionLink.label;
  statusMessage.append(separator, link);
}

function getFormPayload(formData) {
  return {
    full_name: formData.get("full_name").trim().replace(/\s+/g, " "),
    phone: formData.get("phone").trim(),
    email: formData.get("email").trim().toLowerCase() || null,
    inquiry_type: formData.get("inquiry_type"),
    birth_date: formData.get("birth_date") || null,
    birth_time: formData.get("birth_time") || null,
    birth_place: formData.get("birth_place").trim().replace(/\s+/g, " ") || null,
    message: formData.get("message").trim() || null,
    source_page: window.location.href,
  };
}

function buildWhatsAppUrl(payload) {
  const details = [
    "Namaste, I would like to enquire with Astro Jai Saini.",
    `Name: ${payload.full_name || ""}`,
    `Phone: ${payload.phone || ""}`,
    payload.email ? `Email: ${payload.email}` : "",
    payload.inquiry_type ? `Interested in: ${payload.inquiry_type}` : "",
    payload.birth_date ? `Birth date: ${payload.birth_date}` : "",
    payload.birth_time ? `Birth time: ${payload.birth_time}` : "",
    payload.birth_place ? `Birth place: ${payload.birth_place}` : "",
    payload.message ? `Message: ${payload.message}` : "",
  ].filter(Boolean);

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(details.join("\n"))}`;
}

function setButtonLoading(isLoading) {
  const submitButton = form.querySelector("button[type='submit']");
  submitButton.disabled = isLoading;
  submitButton.textContent = isLoading ? "Sending..." : "Send Enquiry";
}

function updateWhatsAppLink() {
  if (!whatsappLink) {
    return;
  }

  const payload = getFormPayload(new FormData(form));
  whatsappLink.href = buildWhatsAppUrl(payload);
}

async function sendToSupabase(payload) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

if (form) {
  form.addEventListener("input", updateWhatsAppLink);
  updateWhatsAppLink();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) {
      return;
    }

    const payload = getFormPayload(new FormData(form));
    const whatsappUrl = buildWhatsAppUrl(payload);

    if (!hasSupabaseConfig) {
      setStatus(
        "The enquiry form is ready for hosting. For now, please send this on WhatsApp.",
        "error",
        { href: whatsappUrl, label: "Open WhatsApp" }
      );
      return;
    }

    setButtonLoading(true);
    setStatus("Sending your enquiry...", "pending");

    try {
      const response = await sendToSupabase(payload);

      if (!response.ok) {
        throw new Error("Submission failed");
      }

      form.reset();
      updateWhatsAppLink();
      setStatus(
        "Thank you. Your enquiry has been received. We will contact you soon.",
        "success"
      );
    } catch (error) {
      setStatus(
        "We could not send the enquiry online. Please use WhatsApp or call +91-6395161551.",
        "error",
        { href: whatsappUrl, label: "Open WhatsApp" }
      );
    } finally {
      setButtonLoading(false);
    }
  });
}
