import os
import html
from build_page_templates import get_shared_header, get_shared_footer, get_shared_drawers_and_modals

SITE_URL = "https://rahull8767.github.io/Gravora_"

PAGES = [
    {
        "path": "policies/shipping",
        "depth": "../../",
        "title": "Shipping & Delivery Policy",
        "eyebrow": "Policies & Care",
        "description": "Pan-India shipping timelines, dispatch schedules, and WhatsApp shipping confirmation for Gravora handcrafted gifts.",
        "body": """
          <h2>Dispatch Timelines</h2>
          <p>Every Gravora piece is crafted in our Nagpur workshop after you confirm your order:</p>
          <ul>
            <li><strong>Ready-to-make catalog items:</strong> Dispatched within <strong>1–2 working days</strong> after order confirmation.</li>
            <li><strong>Personalised &amp; made-to-order pieces:</strong> Dispatched within <strong>2–4 working days</strong> (includes design layout, WhatsApp preview approval, laser engraving, and hand finishing).</li>
            <li><strong>Fully assembled 3D models:</strong> Require additional workshop assembly &amp; curing time as shown on each product page.</li>
          </ul>
          <h2>Pan-India Delivery &amp; Courier Charges</h2>
          <p>We ship across India through trusted domestic courier partners. Shipping charges depend on package weight, dimensions, and destination PIN code, and are confirmed transparently on WhatsApp before you pay.</p>
          <ul>
            <li><strong>Nagpur Local:</strong> Typically 1–2 working days after dispatch.</li>
            <li><strong>Metro &amp; Pan-India:</strong> Typically 4–7 working days after dispatch, depending on courier serviceability.</li>
          </ul>
          <p>Tracking details are shared directly on WhatsApp as soon as your parcel is dispatched.</p>
        """
    },
    {
        "path": "policies/returns",
        "depth": "../../",
        "title": "Returns, Replacements & Cancellations",
        "eyebrow": "Policies & Care",
        "description": "Replacement policy for damaged or defective deliveries and rules for personalised made-to-order Gravora gifts.",
        "body": """
          <h2>Personalised &amp; Made-to-Order Items</h2>
          <p>Because personalised and engraved items are crafted specifically for you (names, dates, portraits, or custom messages), they are <strong>non-returnable</strong> unless they arrive damaged in transit or contain a verified manufacturing error.</p>
          <h2>Reporting Transit Damage (Within 24 Hours)</h2>
          <p>We pack every creation in protective cushioning. In the rare event that your parcel arrives damaged:</p>
          <ul>
            <li>Message us on WhatsApp (<a href="https://wa.me/917447444973" target="_blank" rel="noopener">+91 74474 44973</a>) within <strong>24 hours of delivery</strong>.</li>
            <li>Share a clear <strong>unboxing video or photographs</strong> showing the outer parcel and the damaged item.</li>
            <li>Once verified, we will craft and ship a free replacement (or issue a full refund if a replacement is not feasible).</li>
          </ul>
          <h2>Order Cancellations</h2>
          <p>Orders may be modified or cancelled on WhatsApp <strong>before laser production begins</strong>. Once your engraving preview is approved and production starts, cancellations are not possible.</p>
        """
    },
    {
        "path": "policies/privacy",
        "depth": "../../",
        "title": "Privacy Policy",
        "eyebrow": "Policies & Care",
        "description": "How Gravora collects, uses, and protects customer contact details, order photos, and product reviews.",
        "body": """
          <h2>Information We Collect</h2>
          <p>Gravora operates without mandatory user accounts. When you submit an order enquiry or a product review, we collect only what is needed to fulfil your request:</p>
          <ul>
            <li><strong>Order Enquiries (WhatsApp):</strong> Your name, mobile number, email (optional), delivery address, PIN code, gift notes, and any customisation text or photos you share.</li>
            <li><strong>Customer Reviews:</strong> Your name, optional city/state, star rating, review text, and any customer photos you choose to upload with explicit consent.</li>
          </ul>
          <h2>How We Use Your Photos &amp; Details</h2>
          <ul>
            <li>Photos you send on WhatsApp for portraits or custom engraving are used <strong>solely to fulfil your order</strong> and are never published unless you give explicit permission.</li>
            <li>Delivery details are used only to ship your parcel and coordinate support via WhatsApp or email.</li>
            <li>We do not sell or rent customer data to third parties.</li>
          </ul>
          <h2>Data Retention &amp; Deletion Requests</h2>
          <p>Order records are retained for warranty, replacement, and accounting compliance. You may request removal of your personalisation photos or contact details anytime by emailing <a href="mailto:gravora01@gmail.com">gravora01@gmail.com</a>.</p>
        """
    },
    {
        "path": "policies/terms",
        "depth": "../../",
        "title": "Terms of Service",
        "eyebrow": "Policies & Care",
        "description": "Terms governing WhatsApp ordering, personalisation preview approval, and natural handcrafted variations at Gravora.",
        "body": """
          <h2>1. WhatsApp Ordering &amp; Confirmation</h2>
          <p>This website prepares structured order enquiries sent to our official WhatsApp (<strong>+91 74474 44973</strong>). No online payment is collected on the website. An order is confirmed only after our team verifies stock, customisation feasibility, shipping charges, and payment on WhatsApp.</p>
          <h2>2. Personalisation Preview Approval</h2>
          <p>For personalised engravings and portraits, we share a digital layout preview on WhatsApp prior to production. Please check spellings, dates, and placement carefully — once approved, engraving begins immediately.</p>
          <h2>3. Handmade &amp; Natural Material Variation</h2>
          <p>All creations are laser-crafted and hand-finished in small batches. Because wood, cork, leather, and slate are natural materials, subtle variations in grain pattern, laser burn shade, and dimensions (within ~1–2 mm) are normal and make every piece unique.</p>
          <h2>4. Business Information</h2>
          <p><strong>Brand:</strong> GRAVORA (Handcrafted &amp; Laser-Crafted Gifts)<br>
          <strong>Workshop Location:</strong> Nagpur, Maharashtra, India<br>
          <strong>Business Details:</strong> Available upon request via <a href="mailto:gravora01@gmail.com">gravora01@gmail.com</a></p>
        """
    },
    {
        "path": "how-to-order",
        "depth": "../",
        "title": "How to Order on Gravora",
        "eyebrow": "Ordering Guide",
        "description": "4 simple steps to configure, personalise, and order handcrafted gifts from Gravora via WhatsApp — no account needed.",
        "body": """
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; margin: 20px 0;">
            <div style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: 12px; padding: 18px;">
              <div style="font-weight: 700; color: var(--bronze-gold); font-size: 0.8125rem; text-transform: uppercase;">Step 1</div>
              <h3 style="margin: 6px 0;">Choose Your Piece</h3>
              <p style="font-size: 0.875rem; color: var(--gray-brown-muted);">Browse our catalogue and pick your design, finish, and DIY or Fully Assembled option.</p>
            </div>
            <div style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: 12px; padding: 18px;">
              <div style="font-weight: 700; color: var(--bronze-gold); font-size: 0.8125rem; text-transform: uppercase;">Step 2</div>
              <h3 style="margin: 6px 0;">Personalise It</h3>
              <p style="font-size: 0.875rem; color: var(--gray-brown-muted);">Enter names, dates, or gift notes — no account or sign-up required.</p>
            </div>
            <div style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: 12px; padding: 18px;">
              <div style="font-weight: 700; color: var(--bronze-gold); font-size: 0.8125rem; text-transform: uppercase;">Step 3</div>
              <h3 style="margin: 6px 0;">Send on WhatsApp</h3>
              <p style="font-size: 0.875rem; color: var(--gray-brown-muted);">Fill your delivery address on the checkout page and tap <strong>Confirm Order via WhatsApp</strong>.</p>
            </div>
            <div style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: 12px; padding: 18px;">
              <div style="font-weight: 700; color: var(--bronze-gold); font-size: 0.8125rem; text-transform: uppercase;">Step 4</div>
              <h3 style="margin: 6px 0;">Approve &amp; Pay</h3>
              <p style="font-size: 0.875rem; color: var(--gray-brown-muted);">We confirm shipping, send your engraving preview for approval, and share UPI/payment details on WhatsApp.</p>
            </div>
          </div>
          <p style="margin-top: 20px;"><a href="../products/" class="btn btn-primary">Explore All Creations →</a></p>
        """
    },
    {
        "path": "custom-orders",
        "depth": "../",
        "title": "Custom Orders & Photo Guidelines",
        "eyebrow": "Bespoke Engraving",
        "description": "Tips for sending high-resolution photos, portraits, and vector logos for crisp laser engraving at Gravora.",
        "body": """
          <h2>Photo Guidelines for Portraits &amp; Plaques</h2>
          <p>Our 10W diode laser reproduces crisp details when given a clear source photo:</p>
          <ul>
            <li><strong>High resolution &amp; sharp focus:</strong> Avoid blurry, heavily zoomed, or low-light WhatsApp screenshots when possible. Send the original image as a <em>Document</em> on WhatsApp if available.</li>
            <li><strong>Good lighting &amp; contrast:</strong> Even daylight or bright indoor lighting works best; avoid harsh shadows across faces.</li>
            <li><strong>Front-facing subjects:</strong> Clear faces without obstructions produce the cleanest portrait engraving.</li>
            <li><strong>Accepted formats:</strong> JPG, PNG, WebP (and SVG/PDF for logos or monograms).</li>
          </ul>
          <h2>Preview Before Engraving</h2>
          <p>For every personalised portrait or custom layout, we share a preview on WhatsApp for your confirmation before starting laser production.</p>
          <p style="margin-top: 20px;"><a href="https://wa.me/917447444973?text=Hi%20GRAVORA!%20I'm%20looking%20for%20a%20custom%2Fpersonalised%20gift." target="_blank" rel="noopener" class="btn btn-whatsapp">Chat on WhatsApp for a Custom Order ↗</a></p>
          <hr style="border:0; border-top:1px solid var(--border-light); margin:24px 0;">
          <h2>Request a Custom Design</h2>
          <p style="font-size:0.9rem; color:var(--gray-brown-muted);">Have an idea that isn't in our catalogue yet? Share it below and we'll get back to you on WhatsApp.</p>
          <form id="customDesignRequestForm" onsubmit="submitCustomDesignRequest(event)" style="display:grid; gap:12px; margin-top:14px;">
            <div class="checkout-form-grid">
              <div class="checkout-field">
                <label for="cr_name">Your Name *</label>
                <input id="cr_name" type="text" required placeholder="e.g. Riya Patel">
              </div>
              <div class="checkout-field">
                <label for="cr_wa">WhatsApp Number *</label>
                <input id="cr_wa" type="tel" inputmode="numeric" maxlength="10" required placeholder="10-digit mobile">
              </div>
              <div class="checkout-field">
                <label for="cr_occasion">Occasion (Optional)</label>
                <input id="cr_occasion" type="text" placeholder="e.g. Anniversary, Housewarming">
              </div>
              <div class="checkout-field">
                <label for="cr_budget">Approx. Budget (Optional)</label>
                <input id="cr_budget" type="text" placeholder="e.g. ₹500 – ₹1,000">
              </div>
            </div>
            <div class="checkout-field">
              <label for="cr_idea">Describe Your Custom Idea *</label>
              <textarea id="cr_idea" rows="3" required placeholder="Material, size, text, or design idea..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Submit Custom Design Request</button>
          </form>
          <script>
            async function submitCustomDesignRequest(e) {
              e.preventDefault();
              const payload = {
                customer_name: document.getElementById('cr_name').value.trim(),
                whatsapp: document.getElementById('cr_wa').value.trim(),
                occasion: document.getElementById('cr_occasion').value.trim(),
                budget: document.getElementById('cr_budget').value.trim(),
                idea: document.getElementById('cr_idea').value.trim(),
                status: 'New'
              };
              const sb = window.GravoraSupabase?.getClient();
              if (sb) {
                const { error } = await sb.from('custom_requests').insert(payload);
                if (!error) {
                  window.GravoraApp?.showToast('Custom design request received! We will message you on WhatsApp soon.');
                  e.target.reset();
                  return;
                }
              }
              window.GravoraApp?.openWhatsApp('custom');
            }
          </script>
        """
    },
    {
        "path": "track",
        "depth": "../",
        "title": "Track Your Order Request",
        "eyebrow": "Order Status",
        "description": "Check the live status of your Gravora WhatsApp order request using your GRV-ORD reference number.",
        "body": """
          <p>Enter your Order Reference (e.g. <code>GRV-ORD-20261204-1234</code>) to check your current workshop &amp; shipping status.</p>
          <form onsubmit="lookupGravoraOrder(event)" style="display:flex; gap:10px; flex-wrap:wrap; margin:16px 0;">
            <input id="trackOrderRefInput" type="text" placeholder="GRV-ORD-YYYYMMDD-XXXX" required style="flex:1; min-width:220px; padding:10px 14px; border:1px solid var(--border-light); border-radius:8px;">
            <button type="submit" class="btn btn-primary">Check Status</button>
          </form>
          <div id="trackOrderResult" style="margin-top:16px;"></div>
          <script>
            async function lookupGravoraOrder(e) {
              if (e) e.preventDefault();
              const ref = (document.getElementById('trackOrderRefInput')?.value || '').trim();
              const out = document.getElementById('trackOrderResult');
              if (!ref || !out) return;
              out.innerHTML = '<p style="color:var(--gray-brown-muted);">Checking order status...</p>';
              const sb = window.GravoraSupabase?.getClient();
              if (!sb) { out.innerHTML = '<p>Status service unavailable. Please message us on WhatsApp.</p>'; return; }
              const { data, error } = await sb.rpc('get_order_status', { ref_code: ref });
              const row = Array.isArray(data) ? data[0] : data;
              if (error || !row) {
                out.innerHTML = '<p style="color:#b45309;">No order found for that reference yet. Please verify your code or message us on WhatsApp.</p>';
                return;
              }
              out.innerHTML = `
                <div style="background:var(--cream-clean); border:1px solid var(--border-light); border-radius:10px; padding:16px;">
                  <div><strong>Order Ref:</strong> ${row.order_ref}</div>
                  <div style="margin-top:6px;"><strong>Current Status:</strong> <span style="color:var(--bronze-gold); font-weight:700;">${row.status}</span></div>
                  ${row.city ? `<div style="margin-top:6px;"><strong>Destination:</strong> ${row.city}</div>` : ''}
                  ${row.tracking_link ? `<div style="margin-top:8px;"><a href="${row.tracking_link}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Track Courier ↗</a></div>` : ''}
                </div>
              `;
            }
            document.addEventListener('DOMContentLoaded', () => {
              const q = new URLSearchParams(window.location.search).get('ref');
              if (q) {
                const inp = document.getElementById('trackOrderRefInput');
                if (inp) inp.value = q;
                lookupGravoraOrder();
              }
            });
          </script>
        """
    },
    {
        "path": "contact",
        "depth": "../",
        "title": "Contact & Studio Information",
        "eyebrow": "Get in Touch",
        "description": "Reach Gravora in Nagpur, Maharashtra via WhatsApp or email for custom gifts, bulk orders, and customer support.",
        "body": """
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-bottom: 24px;">
            <div style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: 12px; padding: 18px;">
              <h3 style="margin: 0 0 8px;">Direct Channels</h3>
              <p><strong>WhatsApp:</strong> <a href="https://wa.me/917447444973?text=Hi%20GRAVORA!%20I'd%20like%20to%20know%20more%20about%20your%20products." target="_blank" rel="noopener">+91 74474 44973</a></p>
              <p><strong>Email:</strong> <a href="mailto:gravora01@gmail.com">gravora01@gmail.com</a></p>
              <p><strong>Instagram:</strong> <a href="https://instagram.com/gravora.co" target="_blank" rel="noopener">@gravora.co</a></p>
              <p><strong>Business Hours:</strong> Mon–Sat, 10:00 AM – 7:00 PM IST</p>
            </div>
            <div style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: 12px; padding: 18px;">
              <h3 style="margin: 0 0 8px;">Workshop &amp; Support Details</h3>
              <p><strong>Workshop Location:</strong> Nagpur, Maharashtra, India</p>
              <p><strong>WhatsApp Support:</strong> +91 74474 44973</p>
              <p><strong>Business Inquiries:</strong> <a href="mailto:gravora01@gmail.com">gravora01@gmail.com</a></p>
            </div>
          </div>
          <div style="background: var(--sand-soft); border-radius: 12px; padding: 18px;">
            <h3 style="margin: 0 0 6px;">Customer Support &amp; Grievance Desk</h3>
            <p style="margin: 0; font-size: 0.9rem;">
              <strong>Team:</strong> Gravora Customer Support (Nagpur)<br>
              <strong>Email:</strong> <a href="mailto:gravora01@gmail.com">gravora01@gmail.com</a><br>
              <strong>Response Window:</strong> Within 48 working hours.
            </p>
          </div>
        """
    }
]


def generate_extra_pages(cache_ver="20261205_v26"):
    for page in PAGES:
        out_dir = page["path"]
        os.makedirs(out_dir, exist_ok=True)
        bp = page["depth"]
        canonical = f"{SITE_URL}/{page['path']}/"
        doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>{html.escape(page['title'])} — GRAVORA</title>
  <meta name="description" content="{html.escape(page['description'])}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:title" content="{html.escape(page['title'])} — GRAVORA">
  <meta property="og:description" content="{html.escape(page['description'])}">
  <meta property="og:url" content="{canonical}">
  <meta property="og:site_name" content="GRAVORA">
  <meta property="og:image" content="{SITE_URL}/assets/hero-multi-material.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{bp}css/styles.css?v={cache_ver}">
  <link rel="stylesheet" href="{bp}css/responsive.css?v={cache_ver}">
  <script>window.GRAVORA_BASE_PATH = '{bp}';</script>
  <script src="{bp}data/products.js?v={cache_ver}"></script>
  <script src="{bp}js/configurator.js?v={cache_ver}"></script>
  <script src="{bp}js/cart.js?v={cache_ver}"></script>
  <script src="{bp}js/wishlist.js?v={cache_ver}"></script>
  <script src="{bp}js/delivery.js?v={cache_ver}"></script>
  <script src="{bp}js/app.js?v={cache_ver}"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="{bp}js/supabase-config.js?v={cache_ver}"></script>
</head>
<body>
  {get_shared_header(bp)}
  <main class="wrap" style="padding: 28px 16px 64px; max-width: 900px;">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="{bp}index.html">Home</a>
      <span>/</span>
      <span>{html.escape(page['title'])}</span>
    </nav>
    <div style="margin-bottom: 18px;">
      <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--bronze-gold);">{html.escape(page['eyebrow'])}</span>
      <h1 style="font-size: clamp(1.85rem, 4vw, 2.5rem); margin-top: 4px;">{html.escape(page['title'])}</h1>
    </div>
    <article class="policy-article" style="background: #fff; border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 24px; line-height: 1.7;">
      {page['body']}
    </article>
  </main>
  {get_shared_footer(bp)}
  {get_shared_drawers_and_modals(bp)}
</body>
</html>
"""
        with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(doc)
    print(f"Generated {len(PAGES)} policy/info pages cleanly!")


if __name__ == "__main__":
    generate_extra_pages()
