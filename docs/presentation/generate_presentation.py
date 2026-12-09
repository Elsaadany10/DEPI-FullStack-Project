import pathlib
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT_PPTX = REPO_ROOT / "docs" / "presentation" / "Nile_View_Hotel_Presentation.pptx"
DIAGRAMS = REPO_ROOT / "docs" / "diagrams"
SCREENSHOTS = REPO_ROOT / "docs" / "screenshots"

NAVY = RGBColor(0x0F, 0x23, 0x3C)
NAVY_TINT = RGBColor(0x18, 0x34, 0x56)
GOLD = RGBColor(0xC8, 0x96, 0x3E)
GOLD_LIGHT = RGBColor(0xE8, 0xC8, 0x82)
GOLD_SOFT = RGBColor(0xFB, 0xF5, 0xE9)
IVORY = RGBColor(0xF7, 0xF5, 0xF0)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BORDER = RGBColor(0xDF, 0xD8, 0xCA)
CHARCOAL = RGBColor(0x1E, 0x24, 0x30)
SLATE = RGBColor(0x5B, 0x65, 0x73)
EMERALD = RGBColor(0x1F, 0x7A, 0x5A)
CRIMSON = RGBColor(0xB4, 0x23, 0x18)
BLUE_ACCENT = RGBColor(0x25, 0x63, 0xEB)

FONT_HEAD = "Georgia"
FONT_BODY = "Segoe UI"
FONT_CODE = "Consolas"

SLIDE_W = 13.333
SLIDE_H = 7.5


def new_prs() -> Presentation:
    prs = Presentation()
    prs.slide_width = Inches(SLIDE_W)
    prs.slide_height = Inches(SLIDE_H)
    return prs


def set_bg(slide, color: RGBColor) -> None:
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    fill_color: RGBColor,
    line_color: RGBColor | None = None,
    line_width_pt: float = 1.0,
    rounded: bool = False,
):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded and len(shp.adjustments) > 0:
        shp.adjustments[0] = 0.04
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_color
    if line_color is not None:
        shp.line.color.rgb = line_color
        shp.line.width = Pt(line_width_pt)
    else:
        shp.line.fill.background()
    return shp


def add_textbox(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str = "",
    font_name: str = FONT_BODY,
    font_size: float = 14,
    bold: bool = False,
    italic: bool = False,
    color: RGBColor = CHARCOAL,
    align: PP_ALIGN = PP_ALIGN.LEFT,
    valign: MSO_ANCHOR = MSO_ANCHOR.TOP,
    margin_lr: float = 0.04,
    margin_tb: float = 0.02,
):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(margin_lr)
    tf.margin_right = Inches(margin_lr)
    tf.margin_top = Inches(margin_tb)
    tf.margin_bottom = Inches(margin_tb)
    if text:
        p = tf.paragraphs[0]
        p.alignment = align
        r = p.add_run()
        r.text = text
        r.font.name = font_name
        r.font.size = Pt(font_size)
        r.font.bold = bold
        r.font.italic = italic
        r.font.color.rgb = color
    return tb


def add_bullets(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    items: list[tuple[str, str]],
    font_size: float = 13.0,
    lead_color: RGBColor = NAVY,
    body_color: RGBColor = CHARCOAL,
    bullet_char: str = "▪  ",
    bullet_color: RGBColor = GOLD,
    space_after_pt: float = 6.0,
    line_spacing: float = 1.14,
):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    for idx, (lead, body) in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after_pt)
        p.line_spacing = line_spacing

        if bullet_char:
            rb = p.add_run()
            rb.text = bullet_char
            rb.font.name = FONT_BODY
            rb.font.size = Pt(font_size)
            rb.font.bold = True
            rb.font.color.rgb = bullet_color

        if lead:
            rl = p.add_run()
            rl.text = lead + (" " if body else "")
            rl.font.name = FONT_BODY
            rl.font.size = Pt(font_size)
            rl.font.bold = True
            rl.font.color.rgb = lead_color

        if body:
            r = p.add_run()
            r.text = body
            r.font.name = FONT_BODY
            r.font.size = Pt(font_size)
            r.font.color.rgb = body_color
    return tb


def add_card(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    title: str | None = None,
    accent_color: RGBColor = GOLD,
    bg_color: RGBColor = WHITE,
    border_color: RGBColor = BORDER,
    title_color: RGBColor = NAVY,
    title_size: float = 15.0,
):
    card = add_rect(slide, x, y, w, h, bg_color, border_color, 1.0, rounded=True)
    if accent_color is not None:
        add_rect(slide, x + 0.08, y + 0.01, w - 0.16, 0.055, accent_color)
    if title:
        add_textbox(
            slide,
            x + 0.18,
            y + 0.13,
            w - 0.36,
            0.34,
            title,
            font_name=FONT_HEAD,
            font_size=title_size,
            bold=True,
            color=title_color,
        )
    return card


def add_speaker_pill(slide, speaker_text: str, x: float = 9.55, y: float = 0.34, w: float = 3.18, h: float = 0.38) -> None:
    add_rect(slide, x, y, w, h, NAVY, GOLD, 1.15, rounded=True)
    add_textbox(
        slide,
        x + 0.08,
        y + 0.03,
        w - 0.16,
        h - 0.06,
        speaker_text,
        font_name=FONT_BODY,
        font_size=10.0,
        bold=True,
        color=GOLD_LIGHT,
        align=PP_ALIGN.CENTER,
        valign=MSO_ANCHOR.MIDDLE,
    )


def add_chrome(
    slide,
    eyebrow: str,
    title: str,
    speaker: str,
    slide_num: int,
    total_slides: int = 10,
) -> None:
    set_bg(slide, IVORY)
    add_rect(slide, 0, 0, SLIDE_W, 0.14, NAVY)
    add_rect(slide, 0, 0.14, SLIDE_W, 0.035, GOLD)

    add_textbox(
        slide,
        0.60,
        0.26,
        8.75,
        0.24,
        eyebrow.upper(),
        font_name=FONT_BODY,
        font_size=10.5,
        bold=True,
        color=GOLD,
    )
    add_textbox(
        slide,
        0.60,
        0.48,
        8.80,
        0.48,
        title,
        font_name=FONT_HEAD,
        font_size=23,
        bold=True,
        color=NAVY,
    )
    add_rect(slide, 0.62, 0.99, 0.95, 0.04, GOLD)

    add_speaker_pill(slide, speaker, x=9.55, y=0.34, w=3.18, h=0.38)

    # Footer separator & text
    add_rect(slide, 0.60, 6.95, SLIDE_W - 1.20, 0.015, BORDER)
    add_textbox(
        slide,
        0.60,
        7.02,
        6.5,
        0.30,
        "Nile View Hotel Management System  |  DEPI Full Stack .NET Capstone",
        font_name=FONT_BODY,
        font_size=9.5,
        color=SLATE,
    )
    add_textbox(
        slide,
        7.2,
        7.02,
        3.8,
        0.30,
        "https://nile-view-hotel.runasp.net",
        font_name=FONT_BODY,
        font_size=9.5,
        bold=True,
        color=GOLD,
        align=PP_ALIGN.CENTER,
    )
    add_textbox(
        slide,
        11.4,
        7.02,
        1.33,
        0.30,
        f"Slide {slide_num} / {total_slides}",
        font_name=FONT_BODY,
        font_size=9.5,
        bold=True,
        color=NAVY,
        align=PP_ALIGN.RIGHT,
    )


def add_picture_fit(
    slide,
    img_path: pathlib.Path,
    x: float,
    y: float,
    w: float,
    h: float,
    caption: str | None = None,
    bg_color: RGBColor = WHITE,
    border_color: RGBColor = BORDER,
    caption_color: RGBColor = SLATE,
):
    add_rect(slide, x, y, w, h, bg_color, border_color, 1.0, rounded=True)
    add_rect(slide, x + 0.08, y + 0.01, w - 0.16, 0.05, GOLD)
    pad_x = 0.14
    pad_top = 0.13
    pad_bottom = 0.36 if caption else 0.13
    box_w = w - 2 * pad_x
    box_h = h - pad_top - pad_bottom

    with Image.open(img_path) as im:
        px_w, px_h = im.size

    scale = min(box_w / px_w, box_h / px_h)
    disp_w = px_w * scale
    disp_h = px_h * scale
    img_x = x + pad_x + (box_w - disp_w) / 2
    img_y = y + pad_top + (box_h - disp_h) / 2
    slide.shapes.add_picture(str(img_path), Inches(img_x), Inches(img_y), width=Inches(disp_w), height=Inches(disp_h))

    if caption:
        add_textbox(
            slide,
            x + 0.12,
            y + h - 0.31,
            w - 0.24,
            0.24,
            caption,
            font_name=FONT_BODY,
            font_size=10.0,
            bold=True,
            color=caption_color,
            align=PP_ALIGN.CENTER,
        )


def build_slide_1(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, NAVY)
    add_rect(slide, 0, 0, SLIDE_W, 0.10, GOLD)
    add_rect(slide, 0, 7.40, SLIDE_W, 0.10, GOLD)
    add_rect(slide, 0.60, 0.68, 1.15, 0.05, GOLD)

    add_textbox(
        slide,
        0.60,
        0.82,
        7.0,
        0.30,
        "DEPI FULL STACK .NET CAPSTONE DEFENSE",
        font_name=FONT_BODY,
        font_size=12,
        bold=True,
        color=GOLD_LIGHT,
    )
    add_textbox(
        slide,
        0.60,
        1.20,
        6.9,
        1.55,
        "Nile View Hotel\nManagement System",
        font_name=FONT_HEAD,
        font_size=40,
        bold=True,
        color=WHITE,
    )
    add_textbox(
        slide,
        0.60,
        2.92,
        6.7,
        0.75,
        "Full-Stack Hospitality Operations, Room Booking & Dining Platform built with ASP.NET Core 10, SQL Server & Bilingual EN/AR RTL Frontend",
        font_name=FONT_BODY,
        font_size=15,
        color=RGBColor(0xD6, 0xDF, 0xEA),
    )

    add_rect(slide, 0.60, 3.88, 5.25, 0.50, NAVY_TINT, GOLD, 1.5, rounded=True)
    add_textbox(
        slide,
        0.74,
        3.96,
        5.0,
        0.34,
        "Live Production:  https://nile-view-hotel.runasp.net",
        font_name=FONT_BODY,
        font_size=13.5,
        bold=True,
        color=GOLD_LIGHT,
        valign=MSO_ANCHOR.MIDDLE,
    )

    stats = [
        (".NET 10 + SQL", "ASP.NET Core & EF Core"),
        ("7 Tables · 41 APIs", "3 EF Core Migrations"),
        ("EN / AR RTL", "500+ Bilingual Keys"),
        ("264 / 264 Tests", "GitHub Actions CI"),
    ]
    chip_w = 1.62
    gap = 0.14
    for i, (big, sub) in enumerate(stats):
        cx = 0.60 + i * (chip_w + gap)
        add_rect(slide, cx, 5.65, chip_w, 1.05, NAVY_TINT, RGBColor(0x2E, 0x4E, 0x76), 1.0, rounded=True)
        add_rect(slide, cx + 0.12, 5.65, chip_w - 0.24, 0.04, GOLD)
        add_textbox(slide, cx + 0.06, 5.78, chip_w - 0.12, 0.36, big, font_name=FONT_BODY, font_size=12.0, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
        add_textbox(slide, cx + 0.06, 6.16, chip_w - 0.12, 0.42, sub, font_name=FONT_BODY, font_size=9.5, color=RGBColor(0xB8, 0xC6, 0xD8), align=PP_ALIGN.CENTER)

    # Speaker tag cleanly placed above Team panel
    add_speaker_pill(slide, "Speaker: P1 (Team Leader)", x=9.55, y=0.28, w=3.18, h=0.38)

    rx, ry, rw, rh = 7.75, 0.78, 4.98, 5.92
    add_rect(slide, rx, ry, rw, rh, NAVY_TINT, GOLD, 1.5, rounded=True)
    add_textbox(
        slide,
        rx + 0.24,
        ry + 0.18,
        rw - 0.48,
        0.34,
        "6-Member Capstone Team",
        font_name=FONT_HEAD,
        font_size=18,
        bold=True,
        color=GOLD_LIGHT,
    )
    add_rect(slide, rx + 0.24, ry + 0.56, rw - 0.48, 0.02, GOLD)

    team = [
        ("P1 — Team Leader & Architect", "Security, JWT/RBAC, 7-Table Schema, Migrations, OTP/SMTP & CI"),
        ("P2 — Backend Engineer", "Auth, User Governance, Rooms, Payments, Dashboard & Seeding"),
        ("P3 — Backend Engineer", "Availability, Room & Dining Bookings, BookingRules & API Contract"),
        ("P4 — Frontend Core Engineer", "Shared JS Runtime, EN/AR i18n Engine, Auth/OTP & Booking UI"),
        ("P5 — UI/UX & Discovery", "Luxury Theme, Public Discovery, Custom Date Picker & Accessibility"),
        ("P6 — Admin Portal & QA/Demo", "Operations Dashboard, Admin Portal, Docs & Live Demo Lead"),
    ]
    for idx, (role, desc) in enumerate(team):
        ty = ry + 0.70 + idx * 0.84
        add_rect(slide, rx + 0.22, ty, rw - 0.44, 0.74, NAVY, RGBColor(0x2B, 0x48, 0x6F), 0.75, rounded=True)
        add_textbox(slide, rx + 0.34, ty + 0.06, rw - 0.68, 0.26, role, font_name=FONT_BODY, font_size=11.5, bold=True, color=GOLD_LIGHT)
        add_textbox(slide, rx + 0.34, ty + 0.33, rw - 0.68, 0.36, desc, font_name=FONT_BODY, font_size=10, color=RGBColor(0xE0, 0xE7, 0xF0))


def build_slide_2(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Context & Value Proposition", "Problem Statement & Centralized Solution", "Speaker: P1", 2)

    add_card(slide, 0.60, 1.24, 5.90, 4.42, "Operational Challenges in Mid-Size Hotels", accent_color=CRIMSON, bg_color=WHITE)
    add_bullets(
        slide,
        0.82,
        1.78,
        5.46,
        3.72,
        [
            ("Manual & Fragmented Workflows:", "Disconnected spreadsheets for room availability, check-ins, and dining cause slow front-desk handoffs."),
            ("Double-Booking Race Conditions:", "Concurrent guest requests without synchronization risk assigning the same room to overlapping stays."),
            ("Unverified Accounts & Weak Audit:", "Lack of email verification, password recovery, or payment-balance guards risks fraud and ledger errors."),
            ("No Real-Time KPIs or RTL Arabic:", "Management lacks instant occupancy/revenue visibility and bilingual English/Arabic guest support."),
        ],
        font_size=12.8,
        lead_color=CRIMSON,
        bullet_color=CRIMSON,
        space_after_pt=10.0,
    )

    add_card(slide, 6.83, 1.24, 5.90, 4.42, "Nile View Hotel Centralized Platform", accent_color=EMERALD, bg_color=WHITE)
    add_bullets(
        slide,
        7.05,
        1.78,
        5.46,
        3.72,
        [
            ("Unified Full-Stack Architecture:", "ASP.NET Core 10 REST API + SQL Server + Vanilla ES Modules serving Guest and Staff portals together."),
            ("Concurrency & Turnover Rules:", "SemaphoreSlim booking lock + strict overlap formula prevent double-booking while allowing same-day turnover."),
            ("End-to-End Dining, OTP & Ledger:", "Salted SHA-256 Email OTP via SMTP, dining table reservations, and Cash/Card balance-checked payments."),
            ("Live Bilingual EN/AR & KPIs:", "Zero-reload RTL/LTR Bootstrap 5.3 switching and a date/range Operations Dashboard with quick actions."),
        ],
        font_size=12.8,
        lead_color=EMERALD,
        bullet_color=GOLD,
        space_after_pt=10.0,
    )

    highlights = [
        ("41 REST Endpoints", "9 role-protected controllers with unified ErrorResponse JSON"),
        ("Zero wwwroot Duplication", "Single-source src/frontend served locally and bundled on publish"),
        ("Live Cloud Production", "Automated migrations & idempotent seeding on MonsterASP.NET"),
    ]
    hw = 3.88
    for i, (head, body) in enumerate(highlights):
        hx = 0.60 + i * (hw + 0.245)
        add_rect(slide, hx, 5.86, hw, 0.92, NAVY, GOLD, 1.0, rounded=True)
        add_textbox(slide, hx + 0.16, 5.95, hw - 0.32, 0.30, head, font_name=FONT_HEAD, font_size=14, bold=True, color=GOLD_LIGHT)
        add_textbox(slide, hx + 0.16, 6.26, hw - 0.32, 0.44, body, font_name=FONT_BODY, font_size=10.5, color=WHITE)


def build_slide_3(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Personas & Journeys", "Target Users & Core System Workflows", "Speaker: P1, P5", 3)

    roles = [
        (
            "Public Visitor",
            "AllowAnonymous",
            SLATE,
            [
                ("Explore:", "Home, room types, amenities & dining menus"),
                ("Search:", "Live room availability by dates & guest count"),
                ("Onboard:", "Self-register with strict input validation & OTP"),
            ],
        ),
        (
            "Guest",
            "Policy: GuestUp",
            BLUE_ACCENT,
            [
                ("Verify & Auth:", "6-digit Email OTP, Sign In, Forgot/Change Password"),
                ("Book:", "Room stays (HTL-...) & dining tables (DIN-...) + notes"),
                ("Self-Service:", "View balances & cancel eligible Confirmed bookings"),
            ],
        ),
        (
            "Receptionist",
            "Policy: StaffOnly",
            EMERALD,
            [
                ("Dashboard:", "KPIs, arrivals/departures & quick check-in/out"),
                ("Bookings:", "Create bookings for active guests & manage dining"),
                ("Payments:", "Record Cash/Card payments up to balance; read rooms"),
            ],
        ),
        (
            "Admin",
            "Policy: AdminOnly",
            GOLD,
            [
                ("Catalog:", "Create, edit & soft-deactivate Room Types"),
                ("Inventory:", "Manage Rooms, Maintenance & delete guards"),
                ("Governance:", "Create staff, edit roles & safely delete Users"),
            ],
        ),
    ]
    cw = 2.86
    gap = 0.23
    for i, (rtitle, badge, acc, items) in enumerate(roles):
        cx = 0.60 + i * (cw + gap)
        add_card(slide, cx, 1.24, cw, 3.82, rtitle, accent_color=acc, bg_color=WHITE, title_size=16)
        add_rect(slide, cx + 0.18, 1.72, cw - 0.36, 0.28, IVORY, BORDER, 0.75, rounded=True)
        add_textbox(slide, cx + 0.22, 1.73, cw - 0.44, 0.25, badge, font_name=FONT_CODE, font_size=10, bold=True, color=NAVY, align=PP_ALIGN.CENTER)
        add_bullets(slide, cx + 0.16, 2.12, cw - 0.32, 2.82, items, font_size=11.5, space_after_pt=8.5)

    add_textbox(slide, 0.60, 5.24, 6.0, 0.28, "END-TO-END OPERATIONAL JOURNEY", font_name=FONT_BODY, font_size=10.5, bold=True, color=NAVY)
    steps = [
        ("1. Search", "Dates & guests via custom picker"),
        ("2. Verify OTP", "6-digit SHA-256 email code"),
        ("3. Reserve", "Auto room + dining confirmation"),
        ("4. Front Desk", "Check-in, seat & check-out"),
        ("5. Settle & KPI", "Cash/Card ledger & range stats"),
    ]
    sw = 2.26
    sgap = 0.21
    for i, (st, sd) in enumerate(steps):
        sx = 0.60 + i * (sw + sgap)
        add_rect(slide, sx, 5.58, sw, 1.15, NAVY, GOLD, 1.0, rounded=True)
        add_textbox(slide, sx + 0.12, 5.68, sw - 0.24, 0.30, st, font_name=FONT_HEAD, font_size=13, bold=True, color=GOLD_LIGHT, align=PP_ALIGN.CENTER)
        add_textbox(slide, sx + 0.12, 6.04, sw - 0.24, 0.56, sd, font_name=FONT_BODY, font_size=10.5, color=WHITE, align=PP_ALIGN.CENTER)
        if i < len(steps) - 1:
            add_textbox(slide, sx + sw, 5.90, sgap, 0.40, "›", font_name=FONT_BODY, font_size=20, bold=True, color=GOLD, align=PP_ALIGN.CENTER)


def build_slide_4(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Architecture & Stack", "System Architecture & Technology Stack", "Speaker: P1", 4)

    badges = [
        (".NET 10 Web API", "ASP.NET Core (net10.0), 9 REST controllers, strict DTO isolation, Swagger/OpenAPI in Development."),
        ("EF Core 10 & SQL Server", "AppDbContext with 7 Fluent configurations, SQL CHECK constraints, 3 migrations & DbInitializer."),
        ("Frontend ES Modules", "Zero-build Vanilla JS, Bootstrap 5.3 LTR & RTL bundles, theme.css & 500+ EN/AR i18n keys."),
        ("JWT RBAC & SMTP OTP", "HMAC-SHA256 Bearer auth, GuestUp/StaffOnly/AdminOnly policies, SmtpClient + dev fallback."),
        ("Resilience & Clean DI", "ExceptionMiddleware unified ErrorResponse, IClock abstraction, split Account & Booking DI."),
        ("Cloud Hosting & CI", "MonsterASP.NET production deployment + GitHub Actions CI (restore, build, 264 tests on PR)."),
    ]
    bw, bh = 3.46, 1.38
    bgap_x, bgap_y = 0.20, 0.18
    for idx, (btitle, bdesc) in enumerate(badges):
        col = idx % 2
        row = idx // 2
        bx = 0.60 + col * (bw + bgap_x)
        by = 1.24 + row * (bh + bgap_y)
        add_card(slide, bx, by, bw, bh, btitle, accent_color=GOLD if idx % 2 == 0 else NAVY, title_size=13.5)
        add_textbox(slide, bx + 0.18, by + 0.52, bw - 0.36, 0.78, bdesc, font_name=FONT_BODY, font_size=11, color=CHARCOAL)

    add_rect(slide, 0.60, 5.76, 7.12, 1.02, NAVY, GOLD, 1.0, rounded=True)
    add_textbox(
        slide,
        0.78,
        5.84,
        6.76,
        0.28,
        "Single-Source Frontend Serving (Zero wwwroot Duplication in Git)",
        font_name=FONT_HEAD,
        font_size=13,
        bold=True,
        color=GOLD_LIGHT,
    )
    add_textbox(
        slide,
        0.78,
        6.15,
        6.76,
        0.54,
        "Locally, Program.cs serves ../frontend directly via PhysicalFileProvider. On dotnet publish, HotelManagement.Api.csproj copies src/frontend/** into wwwroot/ automatically.",
        font_name=FONT_BODY,
        font_size=10.5,
        color=WHITE,
    )

    add_picture_fit(
        slide,
        DIAGRAMS / "system-architecture.png",
        7.95,
        1.24,
        4.78,
        5.54,
        caption="System Architecture Diagram",
        caption_color=NAVY,
    )


def build_slide_5(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Data Engineering & Invariants", "Database Design & Domain Business Rules", "Speaker: P1, P2, P3", 5)

    add_card(slide, 0.60, 1.24, 6.90, 2.48, "Normalized SQL Server Schema (7 Tables · 3 Migrations)", accent_color=NAVY)
    add_bullets(
        slide,
        0.80,
        1.72,
        6.50,
        1.84,
        [
            ("7 EF Core Entities:", "Users (+ IsEmailVerified), EmailOtps, RoomTypes, Rooms, Reservations, Payments, DiningReservations."),
            ("3 Migrations:", "InitialCreate -> AddDiningReservations -> AddEmailVerificationAndOtps (auto-migrated at boot)."),
            ("Referential Integrity:", "DeleteBehavior.Restrict guards Reservations, Payments & Dining; Cascade cleans EmailOtps."),
            ("SQL Constraints:", "CHECK rules on roles, statuses, amounts > 0, dates, plus unique email & code indexes."),
        ],
        font_size=10.8,
        space_after_pt=4.0,
        line_spacing=1.10,
    )

    add_card(slide, 0.60, 3.88, 6.90, 2.90, "Core Booking, Pricing & Lifecycle Rules", accent_color=GOLD)
    add_bullets(
        slide,
        0.80,
        4.36,
        6.50,
        2.28,
        [
            ("Stay Bounds (BookingRules):", "CheckIn >= Today, CheckOut > CheckIn, max 30 nights; 1 <= Guests <= MaxGuests."),
            ("Same-Day Turnover:", "existingCheckIn < newCheckOut && existingCheckOut > newCheckIn allows check-in on check-out day."),
            ("Price Snapshot:", "NightlyRate & TotalPrice stored on Reservation so later rate edits never alter active bills."),
            ("Lifecycle & Payments:", "Guests cancel Confirmed stays <= CheckIn; Payments > 0, <= 2 decimals & <= Balance."),
            ("Inventory Guards:", "RoomTypes soft-deactivate (IsActive=false); Rooms block Maintenance/Delete if stays exist."),
        ],
        font_size=10.6,
        space_after_pt=3.5,
        line_spacing=1.10,
    )

    add_picture_fit(
        slide,
        DIAGRAMS / "erd.png",
        7.72,
        1.24,
        5.01,
        5.54,
        caption="Entity Relationship Diagram (ERD)",
        caption_color=NAVY,
    )


def build_slide_6(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Reliability & Defense in Depth", "Concurrency Control & Security Architecture", "Speaker: P1, P2, P3", 6)

    add_card(slide, 0.60, 1.24, 5.28, 2.46, "Booking Concurrency & Trade-Off", accent_color=CRIMSON, title_size=15)
    add_bullets(
        slide,
        0.78,
        1.72,
        4.92,
        1.84,
        [
            ("SemaphoreSlim(1, 1) Lock:", "ReservationService acquires BookingLock.WaitAsync() before overlap checks and picks the lowest RoomNumber."),
            ("Deterministic Conflict:", "Second concurrent request sees the new booking and returns 409 Conflict instead of double-booking."),
            ("Single-Instance Trade-Off:", "Designed for single-node hosting; roadmap upgrades to SQL transactional locks for multi-instance scale."),
        ],
        font_size=10.4,
        space_after_pt=4.0,
        line_spacing=1.10,
    )

    add_card(slide, 0.60, 3.86, 5.28, 2.92, "JWT RBAC, Email OTP & Error Contract", accent_color=NAVY, title_size=15)
    add_bullets(
        slide,
        0.78,
        4.34,
        4.92,
        2.32,
        [
            ("JWT + 3 Policies:", "HMAC-SHA256 (>= 32-char fail-fast Jwt:Key) + GuestUp, StaffOnly, AdminOnly verified via reflection tests."),
            ("Salted SHA-256 OTP:", "Random 6-digit code, 16-byte salt, FixedTimeEquals, 10m expiry, 5-attempt lockout & SMTP/dev fallback."),
            ("Anti-Enumeration:", "IPasswordHasher<User>; login returns 401 before IsActive/IsEmailVerified (403); generic OTP responses."),
            ("IClock & ErrorResponse:", "Deterministic IClock time; ExceptionMiddleware normalizes 400/401/403/404/409/500 JSON payloads."),
        ],
        font_size=10.3,
        space_after_pt=3.5,
        line_spacing=1.10,
    )

    add_picture_fit(
        slide,
        DIAGRAMS / "sequence-room-booking.png",
        6.08,
        1.24,
        6.65,
        5.54,
        caption="Room Booking Sequence Diagram",
        caption_color=NAVY,
    )


def build_slide_7(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Guest Experience & Localization", "Bilingual EN/AR Frontend & Guest Experience", "Speaker: P4, P5", 7)

    # Left column: 2 well-spaced feature cards
    add_card(slide, 0.60, 1.24, 5.65, 2.66, "EN/AR Live RTL/LTR & Custom Date Picker", accent_color=NAVY, title_size=14.5)
    add_bullets(
        slide,
        0.78,
        1.72,
        5.29,
        2.06,
        [
            ("500+ Synchronized Keys:", "DICT.en & DICT.ar in i18n.js translate labels, room categories, dining venues, statuses & page titles."),
            ("Zero-Reload RTL/LTR Swap:", "Toggling EN / Arabic switches <html lang/dir>, swaps bootstrap.min.css <-> bootstrap.rtl.min.css & Cairo/Tajawal fonts."),
            ("Dual-Month Date Picker:", "date-picker.js spans 5 pages with RTL arrow flip, past-date blocking, live night badge & 30-night limit."),
        ],
        font_size=10.8,
        space_after_pt=5.0,
        line_spacing=1.12,
    )

    add_card(slide, 0.60, 4.06, 5.65, 2.72, "Dining, Self-Service & XSS Protection", accent_color=GOLD, title_size=14.5)
    add_bullets(
        slide,
        0.78,
        4.54,
        5.29,
        2.12,
        [
            ("3 Dining Venues:", "Al-Nile Terrace, Lotus Rooftop Lounge & Corniche Café with curated menus & DIN-... bookings (login returnUrl)."),
            ("My Reservations Hub:", "Displays room & dining bookings, guest notes, paid/balance columns & self-cancellation."),
            ("Account UX & XSS Guard:", "Strict regex validation, inline OTP verify on 403 login, 3-step forgot-password, Change Password modal & ui.escapeHtml()."),
        ],
        font_size=10.8,
        space_after_pt=5.0,
        line_spacing=1.12,
    )

    # Right column: 2 crisp website screenshots
    add_picture_fit(
        slide,
        SCREENSHOTS / "Screenshot 2026-12-09 153652.png",
        6.45,
        1.24,
        6.28,
        2.64,
        caption="Guest Portal — Hero Availability Search & Bilingual Navbar",
        caption_color=NAVY,
    )
    add_picture_fit(
        slide,
        SCREENSHOTS / "Screenshot 2026-12-09 153850.png",
        6.45,
        4.04,
        6.28,
        2.74,
        caption="Rooms & Availability — Date Picker & Live Room Cards",
        caption_color=NAVY,
    )


def build_slide_8(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Staff & Management Portal", "Admin & Front-Desk Operations", "Speaker: P2, P6", 8)

    # Left column: 3 crisp operational cards
    cards = [
        (
            "Date & Range KPI Dashboard",
            GOLD,
            [
                ("Flexible Filtering:", "Today, Last 7 Days, This Month & custom date presets (GET /api/dashboard/summary)."),
                ("Past-Date Occupancy:", "Historical inspection (selectedDate < today) includes CheckedOut stays + quick Check-In/Out."),
            ],
        ),
        (
            "Reservations & Payment Ledger",
            EMERALD,
            [
                ("Unified Room & Dining:", "Tabbed queues, filters, staff-assisted booking (GET /api/users/guests) & dining Seat/Complete."),
                ("Balance-Safe Payments:", "Records Cash or Card payments <= remaining balance with RecordedByUserId audit."),
            ],
        ),
        (
            "Safe User & Room Governance",
            CRIMSON,
            [
                ("Role-Aware UI & Room Guards:", "Receptionist read-only rooms; blocks Maintenance (409) & Delete if reservations exist."),
                ("Safe User Delete:", "DELETE /api/users/{id} blocks self (400), last active Admin (409) & FK audit history (409)."),
            ],
        ),
    ]
    ch = 1.74
    cgap = 0.16
    for i, (ctitle, acc, cbullets) in enumerate(cards):
        cy = 1.24 + i * (ch + cgap)
        add_card(slide, 0.60, cy, 5.20, ch, ctitle, accent_color=acc, title_size=14.0)
        add_bullets(slide, 0.78, cy + 0.50, 4.84, ch - 0.58, cbullets, font_size=10.5, space_after_pt=4.0, line_spacing=1.10)

    # Right column: Admin Dashboard screenshot
    add_picture_fit(
        slide,
        SCREENSHOTS / "Screenshot 2026-12-09 153731.png",
        6.02,
        1.24,
        6.71,
        5.54,
        caption="Operations Dashboard — Live KPIs, Occupancy Bar, Arrivals & Dining",
        caption_color=NAVY,
    )


def build_slide_9(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_chrome(slide, "Quality Engineering & Governance", "Quality Assurance (264 Tests) & Team Ownership", "Speaker: P1, P6", 9)

    qa = [
        ("264 / 264 Passing Tests", "0 failed · 0 skipped · dotnet test -c Release (~3s)", EMERALD),
        ("16 Deterministic Suites", "FakeClock + EF Core InMemory + Reflection RBAC checks", NAVY),
        ("GitHub Actions CI Gate", "Automated restore, build & test on PRs to develop & main", GOLD),
    ]
    qw = 3.88
    qgap = 0.245
    for i, (qt, qd, qacc) in enumerate(qa):
        qx = 0.60 + i * (qw + qgap)
        add_rect(slide, qx, 1.24, qw, 0.96, WHITE, BORDER, 1.0, rounded=True)
        add_rect(slide, qx + 0.08, 1.25, qw - 0.16, 0.05, qacc)
        add_textbox(slide, qx + 0.16, 1.38, qw - 0.32, 0.32, qt, font_name=FONT_HEAD, font_size=15, bold=True, color=qacc, align=PP_ALIGN.CENTER)
        add_textbox(slide, qx + 0.16, 1.74, qw - 0.32, 0.36, qd, font_name=FONT_BODY, font_size=10.5, color=SLATE, align=PP_ALIGN.CENTER)

    rows_data = [
        ("Member", "Role Focus", "Primary Codebase Ownership", "Tests / Docs / Diagrams", "Files"),
        ("P1", "Team Lead, Architect & Security", "Program.cs, Common/, Security/, Models/, AppDbContext, Configs, 3 Migrations, OtpService, SmtpEmailSender, CI", "TestHelpers, Security & Email tests, Schema, ERD & Arch diagrams", "84"),
        ("P2", "Backend: Auth, Admin & KPIs", "Auth, Users, RoomTypes, Rooms, Payments & Dashboard Controllers/Services/DTOs, AccountHelpers, DbInitializer", "6 Service test suites (Auth, User, RoomType, Room, Payment, Dashboard) + OTP Seq", "43"),
        ("P3", "Backend: Booking & Dining", "Availability, Reservations & DiningReservations Controllers/Services/DTOs, BookingRules", "7 Service test suites (Availability, Rules, 4 Reservation, Dining), API contract, Class/Booking Seq", "28"),
        ("P4", "Frontend Core & Auth/Booking", "Shared JS (api, auth, config, i18n, layout, ui), register, login, forgot-password, booking, my-reservations", "shared-js-api.md, EN/AR RTL runtime & OTP/Booking client flows", "17"),
        ("P5", "UI/UX, Discovery & Date Picker", "theme.css, styleguide.html, Bootstrap/img assets, index, rooms, room-details, date-picker.js", "Design tokens, accessibility-check.md & Use Case diagram", "27"),
        ("P6", "Admin Portal, Docs & QA/Demo", "All 5 admin/* HTML + JS pages (dashboard, reservations, rooms, room-types, users)", "README, PROJECT_DOCUMENTATION, PRESENTATION_OUTLINE & Live Demo", "13"),
    ]
    tbl_shape = slide.shapes.add_table(len(rows_data), 5, Inches(0.60), Inches(2.36), Inches(12.13), Inches(4.42))
    tbl = tbl_shape.table
    col_widths = [0.75, 2.30, 4.78, 3.55, 0.75]
    for ci, cw in enumerate(col_widths):
        tbl.columns[ci].width = Inches(cw)

    for ri, rdata in enumerate(rows_data):
        for ci, val in enumerate(rdata):
            cell = tbl.cell(ri, ci)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.margin_left = Inches(0.08)
            cell.margin_right = Inches(0.08)
            cell.margin_top = Inches(0.04)
            cell.margin_bottom = Inches(0.04)
            cell.fill.solid()
            if ri == 0:
                cell.fill.fore_color.rgb = NAVY
            elif ri % 2 == 1:
                cell.fill.fore_color.rgb = WHITE
            else:
                cell.fill.fore_color.rgb = GOLD_SOFT

            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER if ci in (0, 4) else PP_ALIGN.LEFT
            run = p.add_run()
            run.text = val
            run.font.name = FONT_BODY
            run.font.size = Pt(10.5 if ri == 0 else 9.5)
            run.font.bold = (ri == 0 or ci in (0, 4))
            if ri == 0:
                run.font.color.rgb = GOLD_LIGHT
            elif ci == 0:
                run.font.color.rgb = NAVY
            else:
                run.font.color.rgb = CHARCOAL


def build_slide_10(prs: Presentation) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, NAVY)
    add_rect(slide, 0, 0, SLIDE_W, 0.10, GOLD)
    add_rect(slide, 0, 7.40, SLIDE_W, 0.10, GOLD)

    add_textbox(slide, 0.60, 0.36, 7.5, 0.28, "LIVE PRODUCTION WALKTHROUGH & CLOSING", font_name=FONT_BODY, font_size=11, bold=True, color=GOLD_LIGHT)
    add_textbox(slide, 0.60, 0.64, 8.6, 0.56, "Live Demo & Panel Q&A", font_name=FONT_HEAD, font_size=30, bold=True, color=WHITE)
    add_rect(slide, 0.62, 1.24, 1.15, 0.045, GOLD)
    add_speaker_pill(slide, "Speaker: P6 (Demo Lead) & Team", x=9.25, y=0.36, w=3.48, h=0.38)

    # Left panel: 5 demo steps + demo credentials
    lx, ly, lw = 0.60, 1.50, 7.15
    add_rect(slide, lx, ly, lw, 4.18, NAVY_TINT, RGBColor(0x2F, 0x52, 0x7A), 1.0, rounded=True)
    add_textbox(slide, lx + 0.24, ly + 0.16, lw - 0.48, 0.34, "5-Step Live Walkthrough on Production", font_name=FONT_HEAD, font_size=16.5, bold=True, color=GOLD_LIGHT)

    demo_steps = [
        ("1. Bilingual Guest Portal:", "Toggle (EN / Arabic) on Home; verify instant RTL layout, typography & currency swap."),
        ("2. Availability & Room Booking:", "Pick stay dates in custom picker -> search live availability -> confirm HTL-... stay."),
        ("3. Dining & My Reservations:", "Reserve a table at Al-Nile Terrace -> inspect room + dining balances & notes."),
        ("4. Operations Dashboard:", "Sign in as Admin -> filter Today / 7 Days / Month KPIs & view Occupancy bar."),
        ("5. Front-Desk & User Guards:", "One-click Check-In, record Cash/Card payment & demonstrate safe User Delete 409 guard."),
    ]
    add_bullets(
        slide,
        lx + 0.24,
        ly + 0.60,
        lw - 0.48,
        3.40,
        demo_steps,
        font_size=12.0,
        lead_color=GOLD_LIGHT,
        body_color=WHITE,
        bullet_char="",
        space_after_pt=8.5,
        line_spacing=1.14,
    )

    add_rect(slide, lx, 5.84, lw, 1.02, NAVY_TINT, GOLD, 1.1, rounded=True)
    add_textbox(slide, lx + 0.20, 5.92, lw - 0.40, 0.24, "Seeded Demo Accounts  (Shared Password: Hotel#12345)", font_name=FONT_BODY, font_size=11, bold=True, color=GOLD_LIGHT)
    add_textbox(
        slide,
        lx + 0.20,
        6.20,
        lw - 0.40,
        0.54,
        "Admin: admin@nileview.example   |   Receptionist: sara@nileview.example\nGuest: mona@example.com",
        font_name=FONT_CODE,
        font_size=10.5,
        color=WHITE,
    )

    # Right top card: Thank You & Q&A
    rx, rw = 7.98, 4.75
    add_rect(slide, rx, 1.50, rw, 2.74, IVORY, GOLD, 1.8, rounded=True)
    add_rect(slide, rx + 0.08, 1.51, rw - 0.16, 0.07, GOLD)
    add_textbox(slide, rx + 0.24, 1.74, rw - 0.48, 0.62, "Thank You!", font_name=FONT_HEAD, font_size=30, bold=True, color=NAVY, align=PP_ALIGN.CENTER)
    add_textbox(slide, rx + 0.24, 2.36, rw - 0.48, 0.36, "Questions & Discussion", font_name=FONT_HEAD, font_size=16, italic=True, color=GOLD, align=PP_ALIGN.CENTER)
    add_rect(slide, rx + 1.35, 2.80, rw - 2.70, 0.03, GOLD)

    add_rect(slide, rx + 0.34, 3.00, rw - 0.68, 0.44, NAVY, GOLD, 1.0, rounded=True)
    add_textbox(slide, rx + 0.38, 3.06, rw - 0.76, 0.32, "https://nile-view-hotel.runasp.net", font_name=FONT_BODY, font_size=12.0, bold=True, color=GOLD_LIGHT, align=PP_ALIGN.CENTER)
    add_textbox(
        slide,
        rx + 0.24,
        3.56,
        rw - 0.48,
        0.54,
        "README.md  ·  PROJECT_DOCUMENTATION.md\nTEAM_DISTRIBUTION.md  ·  264 / 264 Passing Tests",
        font_name=FONT_BODY,
        font_size=10.0,
        color=CHARCOAL,
        align=PP_ALIGN.CENTER,
    )

    # Right bottom backup screenshot preview
    add_picture_fit(
        slide,
        SCREENSHOTS / "Screenshot 2026-12-09 153747.png",
        rx,
        4.42,
        rw,
        2.44,
        caption="Front-Desk Staff Booking Modal (Backup Preview)",
        caption_color=NAVY,
    )


def main() -> None:
    OUT_PPTX.parent.mkdir(parents=True, exist_ok=True)
    prs = new_prs()
    build_slide_1(prs)
    build_slide_2(prs)
    build_slide_3(prs)
    build_slide_4(prs)
    build_slide_5(prs)
    build_slide_6(prs)
    build_slide_7(prs)
    build_slide_8(prs)
    build_slide_9(prs)
    build_slide_10(prs)
    prs.save(str(OUT_PPTX))
    print(f"Generated {OUT_PPTX} ({OUT_PPTX.stat().st_size} bytes, {len(prs.slides)} slides)")


if __name__ == "__main__":
    main()
