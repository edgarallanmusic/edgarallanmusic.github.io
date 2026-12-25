# Waveform peaks

Each album has one JSON file named after its audio folder, for example `war-and-peace.json`.

The file maps each track stem to integer peaks from 0 to 100. The visualizer loads the album file when a track from that album is opened.

To add peaks for a new release:

```
python3 scripts/gen-peaks.py visualizer/audio/<album-slug>
```

The script needs `ffmpeg` and Python with NumPy. If a peaks file is missing, the timeline still seeks with a plain groove.
