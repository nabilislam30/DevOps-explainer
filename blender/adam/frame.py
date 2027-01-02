"""The framing of the reference sheets: 200 pixels per model unit, a 400 x 430 picture, chin at (201.4, 311)."""
import bpy, numpy as np
import look
from lib import *

PPU, W, H, CX, CZ, CUT = 200., 400, 430, 201.4, 311., 422.       # CUT: where the shoulders end


def portrait(k=2., cx=CX, cz=CZ, w=W, h=H):
    """Camera for one portrait at k times the size of the reference."""
    D, z = 12., world([0, 0, .56])[2]
    cam = look.camera((0, -D, z), (0, 0, z), 50, (round(w * k), round(h * k)))
    d, ppm = cam.data, PPU / SCALE
    near = D - .15 * SCALE                              # a long lens: almost no perspective, like the reference
    d.sensor_fit, d.sensor_height = "VERTICAL", 36
    d.lens = ppm * near * 36 / h
    d.shift_x = (w / 2 - cx) / h
    d.shift_y = (cz + .56 * -PPU + .0 - h / 2) / h
    return cam
