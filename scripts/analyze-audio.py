#!/usr/bin/env python3
"""
Scan every MP3 of the La Segona Hora archive and write one JSON line per file.

For each file it records:
  - file facts: relative path, size, modification time
  - the ID3 tags (including the RAC1 JSON embedded in the "comment" tag)
  - the exact audio duration (timestamp + duration of the last audio packet)
  - an audio fingerprint (MD5 of the audio packets, ID3 tags excluded) so that
    the same audio saved under two different dates can be detected

Usage:
  python3 -I scripts/analyze-audio.py "<archive dir>" data/audio-analysis.jsonl [workers]

Requires ffprobe and ffmpeg (brew install ffmpeg).
"""

import concurrent.futures
import json
import os
import re
import subprocess
import sys
import time

YEAR_DIR = re.compile(r"^\d{4}$")
MONTH_DIR = re.compile(r"^(\d{2})-(\d{2})$")
FILE_NAME = re.compile(r"^la-segona-hora-(\d{2})-(\d{2})-(\d{4})\.mp3$", re.IGNORECASE)
MD5 = re.compile(r"MD5=([0-9a-f]{32})")


def run(*args):
    proc = subprocess.run(args, capture_output=True)
    return proc.returncode, proc.stdout.decode("utf-8", "replace"), proc.stderr.decode("utf-8", "replace")


def scan_file(root, rel):
    path = os.path.join(root, rel)
    st = os.stat(path)
    parts = rel.split(os.sep)
    rec = {
        "file": rel,
        "size": st.st_size,
        "modified": time.strftime("%Y-%m-%dT%H:%M:%S%z", time.localtime(st.st_mtime)),
        "folderYear": int(parts[-2]) if YEAR_DIR.match(parts[-2]) else None,
        "folderMonth": int(parts[-1][:2]) if MONTH_DIR.match(parts[-1]) else None,
    }

    match = FILE_NAME.match(os.path.basename(rel))
    if match:
        day, month, year = (int(g) for g in match.groups())
        rec["fileDate"] = "%04d-%02d-%02d" % (year, month, day)

    # 1. container / stream / tag information
    code, out, err = run(
        "ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path
    )
    if code != 0 or not out.strip():
        rec["error"] = err.strip() or "ffprobe failed"
        return rec
    info = json.loads(out)
    fmt = info.get("format") or {}
    streams = info.get("streams") or []
    audio = next((s for s in streams if s.get("codec_type") == "audio"), None)
    cover = next((s for s in streams if (s.get("disposition") or {}).get("attached_pic")), None)

    rec["bitRate"] = int(fmt["bit_rate"]) if fmt.get("bit_rate") else None
    rec["tags"] = fmt.get("tags") or {}
    rec["audio"] = (
        {k: audio.get(k) for k in ("codec_name", "sample_rate", "channels", "bit_rate")} if audio else None
    )
    rec["cover"] = (
        {k: cover.get(k) for k in ("codec_name", "width", "height")} if cover else None
    )

    comment = rec["tags"].get("comment")
    if comment:
        try:
            rec["source"] = json.loads(comment)
        except ValueError:
            rec["source"] = None

    # 2. exact duration: where the last audio packet ends
    code, out, err = run(
        "ffprobe", "-v", "error", "-select_streams", "a:0",
        "-show_entries", "packet=pts_time,duration_time", "-of", "csv=p=0", path,
    )
    lines = [line for line in out.splitlines() if line.strip()]
    if code == 0 and lines:
        try:
            pts, duration = lines[-1].split(",")[:2]
            rec["duration"] = round(float(pts) + float(duration), 3)
            rec["packets"] = len(lines)
        except ValueError:
            rec["durationError"] = "unreadable last packet: %r" % lines[-1]
    else:
        rec["durationError"] = err.strip() or "no audio packets"

    # 3. audio fingerprint (ID3 tags excluded)
    code, out, err = run(
        "ffmpeg", "-v", "error", "-i", path, "-map", "0:a:0", "-c", "copy", "-f", "md5", "-"
    )
    found = MD5.search(out)
    rec["audioMd5"] = found.group(1) if found else None
    errors = [line for line in err.splitlines() if line.strip()]
    if errors:
        rec["ffmpegErrorCount"] = len(errors)
        rec["ffmpegErrors"] = errors[:3]

    return rec


def collect(root):
    files, unexpected = [], []
    for year in sorted(os.listdir(root)):
        year_path = os.path.join(root, year)
        if not os.path.isdir(year_path) or year.startswith("."):
            continue
        for month in sorted(os.listdir(year_path)):
            month_path = os.path.join(year_path, month)
            if not os.path.isdir(month_path) or month.startswith("."):
                continue
            for name in sorted(os.listdir(month_path)):
                if name.startswith("."):
                    continue
                rel = os.path.join(year, month, name)
                if name.lower().endswith(".mp3") and os.path.isfile(os.path.join(month_path, name)):
                    files.append(rel)
                else:
                    unexpected.append(rel)
    return files, unexpected


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    root = os.path.abspath(sys.argv[1])
    out_path = sys.argv[2]
    workers = int(sys.argv[3]) if len(sys.argv) > 3 else 8

    files, unexpected = collect(root)
    started = time.time()
    records = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        for i, rec in enumerate(pool.map(lambda rel: scan_file(root, rel), files), 1):
            records.append(rec)
            if i % 50 == 0 or i == len(files):
                print("%d/%d scanned (%.0fs)" % (i, len(files), time.time() - started), file=sys.stderr)

    records.sort(key=lambda r: r["file"])
    with open(out_path, "w", encoding="utf-8") as fh:
        for rec in records:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")

    failed = [r["file"] for r in records if "error" in r or not r.get("audioMd5") or "duration" not in r]
    print("wrote %d records to %s" % (len(records), out_path), file=sys.stderr)
    if unexpected:
        print("ignored non-mp3 files: %d (e.g. %s)" % (len(unexpected), unexpected[:3]), file=sys.stderr)
    if failed:
        print("PROBLEMS in %d files:" % len(failed), file=sys.stderr)
        for name in failed:
            print("  " + name, file=sys.stderr)


if __name__ == "__main__":
    main()
