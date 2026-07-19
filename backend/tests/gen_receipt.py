"""Generate a synthetic receipt PNG for OCR testing."""
from PIL import Image, ImageDraw, ImageFont
import base64
from pathlib import Path

W, H = 480, 780
img = Image.new("RGB", (W, H), "white")
d = ImageDraw.Draw(img)

# Try loading a monospaced/dejavu font
def font(size, bold=False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()

title = font(26, bold=True)
sub = font(16)
row = font(18)
small = font(14)

y = 20
d.text((140, y), "WALMART", fill="black", font=title); y += 34
d.text((110, y), "Save money. Live better.", fill="black", font=sub); y += 26
d.text((90, y), "1234 Main St, Springfield, USA", fill="black", font=small); y += 20
d.text((140, y), "TEL: (555) 123-4567", fill="black", font=small); y += 26
d.line([(20, y), (W-20, y)], fill="black", width=2); y += 12

items = [
    ("MILK 2% GAL",       3.49),
    ("EGGS LARGE 12CT",   4.19),
    ("BREAD WHOLE WHEAT", 2.79),
    ("BANANAS 3LB",       1.47),
    ("APPLES GALA 4LB",   5.96),
    ("CHICKEN BREAST",   12.85),
    ("COFFEE 12OZ BAG",   8.99),
    ("TOOTHPASTE",        0.99),
    ("LAUNDRY DETERGENT",16.49),
    ("PAPER TOWELS 6PK", 14.25),
]

for name, price in items:
    d.text((30, y), name, fill="black", font=row)
    p = f"${price:.2f}"
    d.text((W-30 - int(row.getlength(p)) if hasattr(row, "getlength") else W-110, y), p, fill="black", font=row)
    y += 26

y += 4
d.line([(20, y), (W-20, y)], fill="black", width=1); y += 8
subtotal = sum(p for _, p in items)
tax = round(subtotal * 0.07, 2)
total = round(subtotal + tax, 2)
d.text((30, y), f"SUBTOTAL", fill="black", font=row)
d.text((W-140, y), f"${subtotal:.2f}", fill="black", font=row); y += 24
d.text((30, y), f"TAX 7%", fill="black", font=row)
d.text((W-140, y), f"${tax:.2f}", fill="black", font=row); y += 24
d.text((30, y), f"TOTAL", fill="black", font=font(20, bold=True))
d.text((W-140, y), f"${total:.2f}", fill="black", font=font(20, bold=True)); y += 32

d.line([(20, y), (W-20, y)], fill="black", width=2); y += 10
d.text((30, y), "PAID VISA ****4321", fill="black", font=small); y += 22
d.text((30, y), "CHANGE  $0.00", fill="black", font=small); y += 26

d.text((30, y), "TC# 1234-5678-9012-3456-7890", fill="black", font=font(18, bold=True)); y += 30
d.text((30, y), "DATE: 01/15/2026  10:32 AM", fill="black", font=small); y += 20
d.text((100, y), "THANK YOU FOR SHOPPING!", fill="black", font=sub)

out = Path(__file__).parent / "receipt.png"
img.save(out, "PNG")
b64 = base64.b64encode(out.read_bytes()).decode()
(Path(__file__).parent / "receipt_b64.txt").write_text(b64)
print(f"Saved {out} ({out.stat().st_size} bytes), b64 len={len(b64)}")
