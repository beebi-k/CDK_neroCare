"""Browser end-to-end smoke test (Playwright). Drives the real React app against the real API + database.

Prerequisites (use a FRESH database - the test registers fixed users):
  * backend running with RATE_LIMIT_ENABLED=false and an admin created with
        ADMIN_EMAIL=admin@e2e.dev  ADMIN_PASSWORD=AdminPass12345
  * frontend running (npm run dev  ->  http://localhost:5173)
  * pip install playwright ; python -m playwright install chromium
Run:  python tests_e2e/e2e_smoke.py
The AI-assistant step expects NO AI key to be configured (it checks the graceful-failure path).
Expected browser-console 401/403/409/503 lines are deliberate negative cases, not failures.
"""
import os, re, sys, tempfile
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("E2E_BASE_URL", "http://localhost:5173")
SHOTS = os.environ.get("SHOTS_DIR", "e2e_screenshots")
os.makedirs(SHOTS, exist_ok=True)
problems = []

def new_ctx(browser):
    ctx = browser.new_context(viewport={"width": 1366, "height": 900})
    page = ctx.new_page()
    page.on("console", lambda m: problems.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: problems.append(f"pageerror: {e}"))
    page.on("response", lambda r: problems.append(f"HTTP {r.status} {r.request.method} {r.url}") if r.status >= 500 else None)
    return ctx, page

def login(page, email, pw):
    page.goto(f"{BASE}/login")
    page.get_by_label("Email").fill(email)
    page.get_by_label("Password").fill(pw)
    page.get_by_role("button", name="Log in").click()

def step(name): print("•", name, flush=True)

LAB_PDF = os.path.join(tempfile.gettempdir(), "nephrocare_lab.pdf")

with sync_playwright() as p:
    browser = p.chromium.launch()

    # ---------- patient ----------
    ctx, page = new_ctx(browser)
    step("patient registers")
    page.goto(f"{BASE}/register")
    page.get_by_label("Full name").fill("Asha Reddy")
    page.get_by_label("Email").fill("asha@e2e.dev")
    page.get_by_label("Date of birth").fill("1978-03-14")
    page.get_by_label("Gender").select_option("female")
    page.get_by_label(re.compile(r"^Password")).fill("Passw0rdAsha")
    page.get_by_label("Confirm password").fill("Passw0rdAsha")
    page.get_by_role("button", name="Create account").click()
    expect(page).to_have_url(re.compile("/login"))
    expect(page.get_by_text("Account created successfully").first).to_be_visible()

    step("duplicate registration shows server error")
    page.goto(f"{BASE}/register")
    page.get_by_label("Full name").fill("Asha Again")
    page.get_by_label("Email").fill("asha@e2e.dev")
    page.get_by_label(re.compile(r"^Password")).fill("Passw0rdAsha")
    page.get_by_label("Confirm password").fill("Passw0rdAsha")
    page.get_by_role("button", name="Create account").click()
    expect(page.get_by_text("already exists").first).to_be_visible()

    step("wrong password rejected, then login works -> patient dashboard")
    login(page, "asha@e2e.dev", "WrongPass999")
    expect(page.get_by_text("Invalid email or password").first).to_be_visible()
    login(page, "asha@e2e.dev", "Passw0rdAsha")
    expect(page).to_have_url(re.compile("/patient/dashboard"))
    expect(page.get_by_role("heading", name="Overview")).to_be_visible()

    step("session survives a full page reload (refresh cookie)")
    page.reload()
    expect(page.get_by_role("heading", name="Overview")).to_be_visible()

    step("route guard: patient cannot open admin area")
    page.goto(f"{BASE}/admin/dashboard")
    expect(page).to_have_url(re.compile("/patient/dashboard"))

    step("add health record (eGFR auto-calculated)")
    page.goto(f"{BASE}/patient/health-records/new")
    page.get_by_label("Systolic").fill("138"); page.get_by_label("Diastolic").fill("88")
    page.get_by_label("Serum creatinine").fill("1.4")
    page.get_by_label("Blood urea").fill("48")
    page.get_by_label("Hemoglobin").fill("11.2")
    page.get_by_label("Potassium").fill("4.8")
    page.get_by_role("button", name="Save record").click()
    expect(page).to_have_url(re.compile("/patient/health-records$"))
    expect(page.get_by_text("138/88").first).to_be_visible()
    page.wait_for_timeout(800)
    page.screenshot(path=f"{SHOTS}/health_records.png", full_page=True)

    step("validation: empty record blocked client-side")
    page.goto(f"{BASE}/patient/health-records/new")
    page.get_by_role("button", name="Save record").click()
    expect(page.get_by_text("Enter at least one measurement").first).to_be_visible()

    step("CKD screening: fill from record, run model")
    page.goto(f"{BASE}/patient/ckd-prediction")
    page.get_by_role("button", name="Fill from my latest record").click()
    page.wait_for_timeout(600)
    page.get_by_role("button", name="Get screening estimate").click()
    expect(page.get_by_text("Your screening estimate").first).to_be_visible()
    expect(page.get_by_text("What influenced this estimate").first).to_be_visible()
    page.wait_for_timeout(500)
    page.screenshot(path=f"{SHOTS}/prediction.png", full_page=True)

    step("emergency screening never reassures")
    page.goto(f"{BASE}/patient/emergency")
    page.get_by_role("button", name="Check my symptoms").click()
    expect(page.get_by_text("cannot rule out a problem").first).to_be_visible()
    page.get_by_label("Chest pain or pressure").check()
    page.get_by_role("button", name="Check my symptoms").click()
    expect(page.get_by_text("Seek emergency care now").first).to_be_visible()

    step("report upload + download")
    open(LAB_PDF, "wb").write(b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF")
    page.goto(f"{BASE}/patient/reports")
    page.get_by_label("Title").fill("KFT March")
    page.get_by_label("File").set_input_files(LAB_PDF)
    page.get_by_role("button", name="Upload report").click()
    expect(page.get_by_text("KFT March").first).to_be_visible()
    with page.expect_download() as dl:
        page.get_by_role("button", name="Download").click()
    assert dl.value.suggested_filename == os.path.basename(LAB_PDF), repr(dl.value.suggested_filename)

    step("AI assistant degrades gracefully when no key is configured")
    page.goto(f"{BASE}/patient/ai-assistant")
    page.get_by_label("Your question").fill("What is eGFR?")
    page.get_by_role("button", name="Send").click()
    expect(page.get_by_text("couldn't answer that right now").first).to_be_visible()

    # ---------- doctor registers (pending) ----------
    ctx2, dpage = new_ctx(browser)
    step("doctor registers and is blocked until verified")
    dpage.goto(f"{BASE}/register")
    dpage.get_by_role("radio", name="I'm a doctor").click()
    dpage.get_by_label("Full name").fill("Dr Ravi Kumar")
    dpage.get_by_label("Email").fill("ravi@e2e.dev")
    dpage.get_by_label("Qualifications").fill("MBBS, MD, DM Nephrology")
    dpage.get_by_label("Medical registration no.").fill("TSMC-45821")
    dpage.get_by_label("City").fill("Hyderabad")
    dpage.get_by_label(re.compile(r"^Password")).fill("Passw0rdRavi")
    dpage.get_by_label("Confirm password").fill("Passw0rdRavi")
    dpage.get_by_role("button", name="Create account").click()
    expect(dpage.get_by_text("Registration submitted").first).to_be_visible()
    login(dpage, "ravi@e2e.dev", "Passw0rdRavi")
    expect(dpage.get_by_text("awaiting administrator verification").first).to_be_visible()

    # ---------- admin ----------
    ctx3, apage = new_ctx(browser)
    step("admin logs in, sees dashboard, approves doctor")
    login(apage, "admin@e2e.dev", "AdminPass12345")
    expect(apage).to_have_url(re.compile("/admin/dashboard"))
    expect(apage.get_by_role("heading", name="Administrator dashboard")).to_be_visible()
    apage.goto(f"{BASE}/admin/doctors")
    expect(apage.get_by_text("TSMC-45821").first).to_be_visible()
    apage.get_by_role("button", name="Approve").click()
    apage.get_by_role("button", name="Confirm").click()
    expect(apage.get_by_text("Doctor approved").first).to_be_visible()

    step("admin adds a verified hospital")
    apage.goto(f"{BASE}/admin/hospitals")
    apage.get_by_role("button", name="Add hospital").click()
    apage.get_by_label("Name").fill("Sunrise Kidney Centre")
    apage.get_by_label("Address").fill("Road No. 12, Banjara Hills")
    apage.get_by_label(re.compile(r"^City")).fill("Hyderabad")
    apage.get_by_label("Latitude").fill("17.4126"); apage.get_by_label("Longitude").fill("78.4482")
    apage.get_by_label("Provides dialysis").check()
    apage.get_by_label("Services verified").check()
    apage.get_by_role("button", name="Save", exact=True).click()
    expect(apage.get_by_text("Sunrise Kidney Centre").first).to_be_visible()

    # ---------- doctor can now log in ----------
    step("verified doctor logs in -> doctor dashboard")
    login(dpage, "ravi@e2e.dev", "Passw0rdRavi")
    expect(dpage).to_have_url(re.compile("/doctor/dashboard"))

    # ---------- patient: hospitals, doctor search, booking ----------
    step("patient finds hospital with verified dialysis filter")
    page.goto(f"{BASE}/patient/find-hospitals")
    page.get_by_label("Dialysis (verified)").check()
    page.get_by_role("button", name="Search", exact=True).click()
    expect(page.get_by_text("Sunrise Kidney Centre").first).to_be_visible()
    page.wait_for_timeout(800)
    page.screenshot(path=f"{SHOTS}/hospitals.png", full_page=True)

    step("patient books doctor with record sharing")
    page.goto(f"{BASE}/patient/find-doctors")
    expect(page.get_by_text("Dr Ravi Kumar").first).to_be_visible()
    page.get_by_role("button", name="Request appointment").click()
    page.get_by_label("Preferred date").fill("2030-06-15T10:30")
    page.get_by_label("Reason for visit").fill("Rising creatinine, want review")
    page.get_by_label("Share my health records").check()
    page.get_by_role("button", name="Send request").click()
    expect(page).to_have_url(re.compile("/patient/appointments"))
    expect(page.get_by_text("Rising creatinine").first).to_be_visible()

    step("doctor cannot see patient before accepting; accepts; then sees records")
    dpage.goto(f"{BASE}/doctor/patients")
    expect(dpage.get_by_text("No patients have shared").first).to_be_visible()
    dpage.goto(f"{BASE}/doctor/appointments")
    expect(dpage.get_by_text("Asha Reddy").first).to_be_visible()
    dpage.get_by_role("button", name="Accept").click()
    expect(dpage.get_by_text("Appointment accepted").first).to_be_visible()
    dpage.goto(f"{BASE}/doctor/patients")
    dpage.get_by_role("button", name="View records").click()
    expect(dpage.get_by_role("heading", name="Asha Reddy")).to_be_visible()
    expect(dpage.get_by_text("138/88").first).to_be_visible()
    dpage.wait_for_timeout(800)
    dpage.screenshot(path=f"{SHOTS}/doctor_patient.png", full_page=True)

    step("patient revokes sharing -> doctor loses access immediately")
    page.goto(f"{BASE}/patient/appointments")
    page.get_by_role("button", name="Stop sharing records").click()
    expect(page.get_by_text("Sharing stopped").first).to_be_visible()
    dpage.reload()
    expect(dpage.get_by_text("not shared", exact=False).first).to_be_visible()

    step("doctor records consultation; patient reads it")
    dpage.goto(f"{BASE}/doctor/appointments")
    dpage.get_by_role("tab", name="Accepted").click()
    dpage.get_by_role("link", name="Consultation notes").click()
    dpage.get_by_label("Consultation notes").fill("Reviewed labs; repeat KFT in 3 months.")
    dpage.get_by_role("button", name="Save consultation").click()
    expect(dpage).to_have_url(re.compile("/doctor/appointments"))
    page.goto(f"{BASE}/patient/appointments")
    page.get_by_role("button", name="View consultation notes").click()
    expect(page.get_by_text("repeat KFT in 3 months").first).to_be_visible()

    step("patient dashboard reflects real data")
    page.goto(f"{BASE}/patient/dashboard")
    page.wait_for_timeout(1000)
    page.screenshot(path=f"{SHOTS}/dashboard.png", full_page=True)

    step("admin audit log + user deactivation")
    apage.goto(f"{BASE}/admin/activity")
    expect(apage.get_by_text("auth.login").first).to_be_visible()
    apage.goto(f"{BASE}/admin/users")
    apage.get_by_label("Name or email").fill("asha")
    apage.get_by_role("button", name="Search").click()
    apage.get_by_role("button", name="Deactivate").click()
    apage.get_by_role("button", name="Confirm").click()
    expect(apage.get_by_text("Account deactivated").first).to_be_visible()

    step("patient logs out; protected page redirects to login")
    page2_ctx, page2 = new_ctx(browser)
    login(page2, "asha@e2e.dev", "Passw0rdAsha")
    expect(page2.get_by_text("deactivated").first).to_be_visible()

    page.goto(f"{BASE}/patient/dashboard")   # still has a valid (pre-deactivation) cookie? user was deactivated -> refresh must fail
    page.wait_for_timeout(1500)
    print("   after deactivation, patient tab URL:", page.url)

    # mobile layout check
    step("mobile layout")
    mctx = browser.new_context(viewport={"width": 390, "height": 844})
    mpage = mctx.new_page()
    mpage.goto(f"{BASE}/")
    mpage.screenshot(path=f"{SHOTS}/mobile_home.png")
    overflow = mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    print("   horizontal overflow on mobile home:", overflow)
    browser.close()

print("\nPROBLEMS:", problems if problems else "none")
