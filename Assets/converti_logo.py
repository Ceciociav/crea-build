import os
from PIL import Image

INPUT_FILE = "eventi_logo.png"
OUTPUT_FILE = "eventi_logo.webp"
MAX_SIZE = 512      # Lato massimo in px
QUALITY = 85        # Qualità WebP
PADDING = 8         # Piccolo margine trasparente dopo il ritaglio

def converti():
    if not os.path.exists(INPUT_FILE):
        print(f"Errore: file '{INPUT_FILE}' non trovato in questa cartella.")
        return

    with Image.open(INPUT_FILE) as img:
        img = img.convert("RGBA")

        # 1. Ritaglia i bordi trasparenti vuoti
        bbox = img.getbbox()
        if bbox:
            img = img.crop(bbox)

        # 2. Ridimensiona mantenendo le proporzioni
        img.thumbnail((MAX_SIZE - PADDING * 2, MAX_SIZE - PADDING * 2), Image.Resampling.LANCZOS)

        # 3. Aggiunge un piccolo padding uniforme trasparente
        w, h = img.size
        canvas = Image.new("RGBA", (w + PADDING * 2, h + PADDING * 2), (0, 0, 0, 0))
        canvas.paste(img, (PADDING, PADDING), img)

        # 4. Salva in WebP ottimizzato
        canvas.save(OUTPUT_FILE, "WEBP", quality=QUALITY, method=6)

    kb_prima = os.path.getsize(INPUT_FILE) / 1024
    kb_dopo = os.path.getsize(OUTPUT_FILE) / 1024
    print(f"Fatto! {OUTPUT_FILE} creato ({canvas.size[0]}x{canvas.size[1]}px)")
    print(f"Peso: {kb_prima:.1f} KB -> {kb_dopo:.1f} KB (-{(1 - kb_dopo / kb_prima) * 100:.0f}%)")

if __name__ == "__main__":
    converti()