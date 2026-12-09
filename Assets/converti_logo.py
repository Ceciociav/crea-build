import os
from collections import deque
from PIL import Image

INPUT_FILE = "scrittura_logo.jpeg"
OUTPUT_FILE = "scrittura_logo.png"
MAX_SIZE = 512         # Lato massimo in px
QUALITY = 85           # Qualità WebP
PADDING = 8            # Piccolo margine trasparente dopo il ritaglio
WHITE_THRESHOLD = 238  # Soglia bianco/quasi bianco (0-255): abbassa a 225-230 se resta un alone


def rimuovi_sfondo_bianco(img: Image.Image, threshold: int = WHITE_THRESHOLD) -> Image.Image:
    """Rende trasparente lo sfondo bianco connesso ai bordi, preservando il bianco interno."""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()

    def is_white(r, g, b, a):
        return a > 0 and r >= threshold and g >= threshold and b >= threshold

    visited = bytearray(w * h)
    queue = deque()

    # Avvia il controllo lungo tutto il perimetro dell'immagine
    for x in range(w):
        for y in (0, h - 1):
            if is_white(*px[x, y]):
                visited[y * w + x] = 1
                queue.append((x, y))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            if is_white(*px[x, y]):
                visited[y * w + x] = 1
                queue.append((x, y))

    # Flood-fill sui pixel bianchi collegati ai bordi
    while queue:
        x, y = queue.popleft()
        px[x, y] = (255, 255, 255, 0)

        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx] and is_white(*px[nx, ny]):
                    visited[idx] = 1
                    queue.append((nx, ny))

    return img


def converti():
    if not os.path.exists(INPUT_FILE):
        print(f"Errore: file '{INPUT_FILE}' non trovato in questa cartella.")
        return

    with Image.open(INPUT_FILE) as img:
        img = img.convert("RGBA")

        # 0. Rimuove eventuale sfondo bianco connesso ai bordi
        img = rimuovi_sfondo_bianco(img)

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