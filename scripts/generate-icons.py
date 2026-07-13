"""Generate square PWA icons for Android adaptive icons and iOS."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
ICON_DIR = PUBLIC / "icons"

BACKGROUND = "#000000"
TEXT_COLOR = "#FFFFFF"
TEXT = "用神"

FONT_CANDIDATES = [
    Path(r"C:\Windows\Fonts\STSONG.TTF"),
    Path(r"C:\Windows\Fonts\simsun.ttc"),
    Path(r"C:\Windows\Fonts\msyh.ttc"),
    Path("/System/Library/Fonts/STSong.ttf"),
    Path("/System/Library/Fonts/PingFang.ttc"),
    Path("/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc"),
]


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in FONT_CANDIDATES:
        if path.exists():
            try:
                return ImageFont.truetype(str(path), size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def draw_icon(size: int) -> Image.Image:
    image = Image.new("RGB", (size, size), BACKGROUND)
    draw = ImageDraw.Draw(image)

    # Keep glyphs inside Android maskable safe zone (~66% diameter).
    font_size = max(16, int(size * 0.34))
    font = load_font(font_size)

    bbox = draw.textbbox((0, 0), TEXT, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x = (size - text_w) / 2 - bbox[0]
    y = (size - text_h) / 2 - bbox[1]
    draw.text((x, y), TEXT, fill=TEXT_COLOR, font=font)
    return image


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG", optimize=True)
    print(f"wrote {path} ({image.size[0]}x{image.size[1]})")


def main() -> None:
    icon_512 = draw_icon(512)
    icon_192 = icon_512.resize((192, 192), Image.Resampling.LANCZOS)
    apple_touch = icon_512.resize((180, 180), Image.Resampling.LANCZOS)
    favicon = icon_512.resize((32, 32), Image.Resampling.LANCZOS)

    save_png(icon_512, ICON_DIR / "icon-512.png")
    save_png(icon_512, ICON_DIR / "icon-512-maskable.png")
    save_png(icon_192, ICON_DIR / "icon-192.png")
    save_png(apple_touch, PUBLIC / "apple-touch-icon.png")
    save_png(favicon, PUBLIC / "favicon.png")


if __name__ == "__main__":
    main()
