"""Generate original local PDF test fixtures. Requires pypdf (BSD-3) and reportlab (BSD)."""
from pathlib import Path
from pypdf import PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
import io
import struct
import zlib

HERE = Path(__file__).resolve().parent

def write(writer, name):
    with (HERE / name).open('wb') as stream:
        writer.write(stream)

rotated = PdfWriter()
for degrees in (90, 0, 90):
    page = rotated.add_blank_page(width=400, height=600)
    page.rotate(degrees)
write(rotated, 'rotated.pdf')

bookmarks = PdfWriter()
for index in range(3):
    bookmarks.add_blank_page(width=400, height=600)
    bookmarks.add_outline_item(f'Chapter {index + 1}', index)
write(bookmarks, 'bookmarks.pdf')

large = PdfWriter()
for _ in range(300):
    large.add_blank_page(width=400, height=600)
write(large, '300-pages.pdf')

protected = PdfWriter()
protected.add_blank_page(width=400, height=600)
protected.encrypt('opendesk-test', algorithm='AES-128')
write(protected, 'password-protected.pdf')

form_bytes = io.BytesIO()
form = canvas.Canvas(form_bytes, pagesize=(400, 600))
form.drawString(40, 540, 'Original OpenDesk test form')
form.acroForm.textfield(name='sample_name', tooltip='Name', x=40, y=460, width=200, height=28)
form.acroForm.checkbox(name='approved', tooltip='Approved', x=40, y=410)
form.save()
(HERE / 'form-fields.pdf').write_bytes(form_bytes.getvalue())

def chunk(kind, payload):
    return struct.pack('>I', len(payload)) + kind + payload + struct.pack('>I', zlib.crc32(kind + payload) & 0xffffffff)
size = 500
rows = []
for y in range(size):
    row = bytearray([0])
    for x in range(size):
        dark = 100 < y < 130 and 80 < x < 420 or 175 < y < 190 and 80 < x < 360
        row.extend((30, 42, 36) if dark else (245, 245, 240))
    rows.append(row)
png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(b''.join(rows), 9)) + chunk(b'IEND', b'')
scan = io.BytesIO()
page = canvas.Canvas(scan, pagesize=(500, 500))
page.drawImage(ImageReader(io.BytesIO(png)), 0, 0, width=500, height=500)
page.save()
(HERE / 'scanned-image-only.pdf').write_bytes(scan.getvalue())
(HERE / 'truncated.pdf').write_bytes((HERE / 'rotated.pdf').read_bytes()[:130])
