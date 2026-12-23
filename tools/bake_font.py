"""Bakes a TrueType font into the pack `chart.font` reads.

    python tools/bake_font.py fonts/Roboto-Regular.ttf fonts/roboto-regular.pack

Chrome hints text with skrifa's port of FreeType's light auto-hinter. It moves points only up and down, so a pack holds
each glyph's x in font units once, and at every whole size from 8 to 24 px its hinted y and one x shift (zero for all
but the minus sign). Kerning and ligatures come from
HarfBuzz, which Chrome uses too. Needs freetype-py, uharfbuzz and fonttools.
"""
import struct
import sys

import freetype as ft
import uharfbuzz as hb
from fontTools.ttLib import TTFont

SIZES = range(8, 25)
CHARS = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x2212]


def bake(path):
    blob = hb.Blob.from_file_path(path)
    hb_font = hb.Font(hb.Face(blob))
    face = ft.Face(path)

    def shape(text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(hb_font, buf, {})
        return [(g.codepoint, p.x_advance, p.x_offset) for g, p in zip(buf.glyph_infos, buf.glyph_positions)]

    glyphs = [(c, *shape(chr(c))[0][:2]) for c in CHARS]
    index = {c: i for i, (c, _, _) in enumerate(glyphs)}
    ligatures = []
    for text in ('ffi', 'ffl', 'ff', 'fi', 'fl'):
        got = shape(text)
        if len(got) == 1:
            ligatures.append((*[index[ord(c)] for c in text.ljust(3, '\0') if c != '\0'], *[0xFFFF] * (3 - len(text)), len(glyphs)))
            glyphs.append((0xE000 + len(ligatures), *got[0][:2]))
    kerns = []
    for i, a in enumerate(CHARS):
        for j, b in enumerate(CHARS):
            if 0x20 in (a, b):
                continue  # Chrome shapes each word on its own, so nothing kerns with a space
            got = shape(chr(a) + chr(b))
            if len(got) != 2:
                continue
            assert got[0][0] == glyphs[i][1] and got[1] == (glyphs[j][1], glyphs[j][2], 0), (chr(a), chr(b))
            if got[0][1] != glyphs[i][2]:
                kerns.append((i, j, got[0][1] - glyphs[i][2]))
    out = bytearray(b'BCF1')
    table = TTFont(path)
    typo = table['OS/2']
    hhea = table['hhea']
    out += struct.pack('<4H4h2B', face.units_per_EM, len(glyphs), len(ligatures), len(kerns), typo.sTypoAscender,
                       typo.sTypoDescender, hhea.ascent, hhea.descent, SIZES[0], SIZES[-1])
    for code, gid, advance in glyphs:
        face.set_pixel_sizes(0, SIZES[0])
        face.load_glyph(gid, ft.FT_LOAD_NO_SCALE)
        raw = face.glyph.outline
        points, tags, ends = list(raw.points), list(raw.tags), list(raw.contours)
        assert len(points) < 256 and len(ends) < 256
        out += struct.pack('<IH2B', code, advance, len(points), len(ends))
        out += bytes(ends) + bytes(t & 1 for t in tags) + struct.pack(f'<{len(points)}h', *[x for x, _ in points])
        for size in SIZES:
            face.set_char_size(size * 64)
            face.load_glyph(gid, ft.FT_LOAD_TARGET_LIGHT | ft.FT_LOAD_FORCE_AUTOHINT | ft.FT_LOAD_NO_BITMAP)
            hinted = face.glyph.outline.points
            assert len(hinted) == len(points)
            scale = ((size * 64 << 16) + face.units_per_EM // 2) // face.units_per_EM
            shifts = {hx - (abs(x) * scale + 0x8000 >> 16) * (1 if x >= 0 else -1) for (x, _), (hx, _) in zip(points, hinted)}
            assert len(shifts) <= 1, (code, size, shifts)
            out += struct.pack('<h', *(shifts or {0}))
            out += struct.pack(f'<{len(points)}h', *[y for _, y in hinted])
    for lig in ligatures:
        out += struct.pack('<4H', *lig)
    for kern in kerns:
        out += struct.pack('<2Hh', *kern)
    return bytes(out)


if __name__ == '__main__':
    data = bake(sys.argv[1])
    with open(sys.argv[2], 'wb') as f:
        f.write(data)
    print(sys.argv[2], len(data))
