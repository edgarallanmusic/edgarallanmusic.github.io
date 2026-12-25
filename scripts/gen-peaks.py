#!/usr/bin/env python3
"""Build compact waveform peaks for the visualizer timeline.

Reads every MP3 under visualizer/audio/<album>/ and writes
visualizer/peaks/<album>.json. Each track maps to integer peaks 0..100.

Usage:
  python3 scripts/gen-peaks.py
  python3 scripts/gen-peaks.py visualizer/audio/war-and-peace
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "visualizer" / "audio"
OUT = ROOT / "visualizer" / "peaks"
BUCKETS = 240
SAMPLE_RATE = 22050


def decode_mono(path: Path) -> np.ndarray:
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(path),
        "-ac", "1", "-ar", str(SAMPLE_RATE),
        "-f", "f32le", "pipe:1",
    ]
    raw = subprocess.check_output(cmd)
    audio = np.frombuffer(raw, dtype=np.float32)
    if audio.size == 0:
        raise RuntimeError("no samples in " + str(path))
    return audio


def peaks_for(path: Path) -> list[int]:
    audio = decode_mono(path)
    n = audio.size
    edges = np.linspace(0, n, BUCKETS + 1, dtype=np.int64)
    raw = np.zeros(BUCKETS, dtype=np.float64)
    for i in range(BUCKETS):
        chunk = audio[edges[i]:edges[i + 1]]
        if chunk.size == 0:
            continue
        mag = np.abs(chunk.astype(np.float64))
        p97 = float(np.percentile(mag, 97))
        rms = float(np.sqrt(np.mean(np.square(chunk.astype(np.float64)))))
        raw[i] = 0.6 * p97 + 0.4 * rms * 1.4
    scale = float(np.percentile(raw, 99.5))
    if scale <= 0:
        scale = 1.0
    norm = np.clip(raw / scale, 0.0, 1.0)
    smooth = norm.copy()
    if BUCKETS > 2:
        smooth[1:-1] = 0.2 * norm[:-2] + 0.6 * norm[1:-1] + 0.2 * norm[2:]
        smooth[0] = 0.6 * norm[0] + 0.4 * norm[1]
        smooth[-1] = 0.6 * norm[-1] + 0.4 * norm[-2]
    smooth = np.clip(smooth, 0.0, 1.0)
    return [int(round(v * 100)) for v in smooth]


def albums_from_args(args: list[str]) -> list[Path]:
    if not args:
        return sorted(p for p in AUDIO.iterdir() if p.is_dir())
    out = []
    for arg in args:
        path = Path(arg)
        if not path.is_absolute():
            path = (ROOT / path).resolve()
        if path.is_file() and path.suffix.lower() == ".mp3":
            out.append(path.parent)
        elif path.is_dir():
            if path == AUDIO:
                out.extend(sorted(p for p in AUDIO.iterdir() if p.is_dir()))
            else:
                out.append(path)
        else:
            raise SystemExit("not an album folder or mp3: " + arg)
    seen = []
    for item in out:
        if item not in seen:
            seen.append(item)
    return seen


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for album in albums_from_args(sys.argv[1:]):
        tracks = {}
        for mp3 in sorted(album.glob("*.mp3")):
            tracks[mp3.stem] = peaks_for(mp3)
            print(album.name + "/" + mp3.name, flush=True)
        dest = OUT / (album.name + ".json")
        dest.write_text(json.dumps(tracks, separators=(",", ":")) + "\n", encoding="utf-8")
        print("wrote", dest.relative_to(ROOT), dest.stat().st_size, "bytes", flush=True)


if __name__ == "__main__":
    main()
