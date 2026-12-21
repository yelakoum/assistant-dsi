"""Import the creator's own voice recording for a video and rebuild its timing.json.

Usage:
    .venv/bin/python import_voice.py chatgpt-tokens path/to/chatgpt-1.m4a

What it does:
  1. Cleans the recording (high-pass, denoise, loudness -16 LUFS).
  2. Splits it into speech chunks at pauses, then picks, for each paragraph of the
     script, the run of chunks that best matches the reference reading
     (DTW on MFCCs). Failed takes and noises between paragraphs are dropped.
  3. Maps every word of the reference reading onto the recording through the DTW
     path, so subtitles and word-triggered animations follow the real voice.
  4. Writes public/<video>/audio/segment_XX.mp3 and public/<video>/timing.json.

The reference reading (the TTS placeholder from generate_audio.py) is kept in
public/<video>/reference/ so the import can be re-run on a new take.
"""

from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
import tempfile
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
FPS = 60
GAP_FRAMES = 6
SR = 22050
HOP = 256  # ~11.6 ms per MFCC frame
PARAGRAPH_GAP = 0.6  # pauses longer than this split the recording into chunks
SKIP_PENALTY = 0.35  # cost of dropping a chunk (failed take, noise)


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True, capture_output=True)


def load_clean(src: Path, tmp: Path) -> np.ndarray:
    out = tmp / "clean.wav"
    run([
        "ffmpeg", "-y", "-i", str(src), "-ac", "1", "-ar", str(SR), "-af",
        "highpass=f=80,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5:LRA=11", str(out),
    ])
    y, _ = librosa.load(out, sr=SR, mono=True)
    return y


def features(y: np.ndarray) -> np.ndarray:
    m = librosa.feature.mfcc(y=y, sr=SR, n_mfcc=20, hop_length=HOP)[1:]  # drop energy
    m = (m - m.mean(axis=1, keepdims=True)) / (m.std(axis=1, keepdims=True) + 1e-6)
    return m


def chunks_of(y: np.ndarray) -> list[tuple[int, int]]:
    """Speech regions (samples) separated by pauses longer than PARAGRAPH_GAP."""
    regions = librosa.effects.split(y, top_db=32, frame_length=1024, hop_length=HOP)
    merged: list[list[int]] = []
    for s, e in regions:
        if merged and (s - merged[-1][1]) / SR < PARAGRAPH_GAP:
            merged[-1][1] = e
        else:
            merged.append([s, e])
    return [(s, e) for s, e in merged if (e - s) / SR > 0.25]


def dtw(ref: np.ndarray, usr: np.ndarray) -> tuple[float, np.ndarray]:
    D, wp = librosa.sequence.dtw(X=ref, Y=usr, metric="cosine")
    cost = D[-1, -1] / len(wp)
    return cost, wp[::-1]


def align(video: str, recording: Path) -> None:
    vdir = PUBLIC / video
    ref_dir = vdir / "reference"
    if not ref_dir.exists():  # first import: keep the TTS reading as reference
        ref_dir.mkdir(parents=True)
        shutil.copy(vdir / "timing.json", ref_dir / "timing.json")
        shutil.copytree(vdir / "audio", ref_dir / "audio")
    ref_timing = json.loads((ref_dir / "timing.json").read_text())
    segments = ref_timing["segments"]

    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        y = load_clean(recording, tmp)
        chunks = chunks_of(y)
        refs = []
        for seg in segments:
            r, _ = librosa.load(ref_dir / "audio" / Path(seg["audioFile"]).name, sr=SR, mono=True)
            r, _ = librosa.effects.trim(r, top_db=32)
            refs.append(features(r))
        print(f"{len(chunks)} speech chunks for {len(segments)} paragraphs")

        # cost[p][(i, j)] for runs of up to 5 consecutive chunks.
        n, m = len(segments), len(chunks)
        cache: dict[tuple[int, int, int], float] = {}

        # The reader's overall pace compared with the reference reading.
        speech = sum(e - s for s, e in chunks) / SR
        ref_speech = sum(r.shape[1] for r in refs) * HOP / SR
        pace = speech / ref_speech
        # Pause before each chunk: paragraphs start after the longer pauses.
        gap_before = [9.0] + [(chunks[k][0] - chunks[k - 1][1]) / SR for k in range(1, len(chunks))]
        gap_after = gap_before[1:] + [9.0]

        def skip(a: int, b: int) -> float:
            """Cost of dropping chunks a..b-1: cheap only for failed takes (followed by a long pause)."""
            return sum(SKIP_PENALTY if gap_after[c] >= 1.5 else 3.0 for c in range(a, b))

        def run_cost(p: int, i: int, j: int) -> float:
            key = (p, i, j)
            if key not in cache:
                s, e = chunks[i][0], chunks[j][1]
                usr = features(y[s:e])
                c, _ = dtw(refs[p], usr)
                # Duration must match the reference at the reader's pace…
                ratio = (usr.shape[1] / refs[p].shape[1]) / pace
                c += 1.5 * abs(math.log(ratio))
                # …and a paragraph should begin after a real pause.
                c += 0.25 * max(0.0, 0.9 - gap_before[i])
                cache[key] = c
            return cache[key]

        INF = float("inf")
        best = [[INF] * m for _ in range(n)]
        back: list[list[tuple[int, int] | None]] = [[None] * m for _ in range(n)]
        for p in range(n):
            for j in range(m):
                for i in range(max(0, j - 4), j + 1):
                    c = run_cost(p, i, j)
                    if p == 0:
                        prev, k = skip(0, i), -1
                        total = prev + c
                        if total < best[p][j]:
                            best[p][j], back[p][j] = total, (i, k)
                    else:
                        for k in range(0, i):
                            if best[p - 1][k] == INF:
                                continue
                            total = best[p - 1][k] + skip(k + 1, i) + c
                            if total < best[p][j]:
                                best[p][j], back[p][j] = total, (i, k)
        end = min(range(m), key=lambda j: best[n - 1][j] + skip(j + 1, m))
        runs: list[tuple[int, int]] = []
        j = end
        for p in range(n - 1, -1, -1):
            i, k = back[p][j]  # type: ignore[misc]
            runs.append((i, j))
            j = k
        runs.reverse()
        used = {c for i, j in runs for c in range(i, j + 1)}
        dropped = [c for c in range(m) if c not in used]
        if dropped:
            print("dropped chunks (failed takes / noise):", [(round(chunks[c][0] / SR, 1), round(chunks[c][1] / SR, 1)) for c in dropped])

        out_audio = vdir / "audio"
        out_audio.mkdir(exist_ok=True)
        new_segments = []
        start_frame = 0
        for p, ((i, j), seg) in enumerate(zip(runs, segments)):
            s = max(0, chunks[i][0] - int(0.08 * SR))
            e = min(len(y), chunks[j][1] + int(0.25 * SR))
            piece = y[s:e]
            usr = features(piece)
            _, wp = dtw(refs[p], usr)
            # Reference word times are relative to the untrimmed TTS file: re-anchor on its speech start.
            r_full, _ = librosa.load(ref_dir / "audio" / Path(seg["audioFile"]).name, sr=SR, mono=True)
            _, (r_start, _) = librosa.effects.trim(r_full, top_db=32)
            ref_to_usr = np.full(refs[p].shape[1], -1, dtype=int)
            for a, b in wp:  # first user frame matched to each reference frame
                if ref_to_usr[a] < 0:
                    ref_to_usr[a] = b
            ref_to_usr = np.maximum.accumulate(np.where(ref_to_usr < 0, 0, ref_to_usr))

            def map_frame(f60: int) -> int:
                ref_frame = int(((f60 / FPS) * SR - r_start) / HOP)
                ref_frame = min(max(ref_frame, 0), len(ref_to_usr) - 1)
                return int(round(ref_to_usr[ref_frame] * HOP / SR * FPS))

            words = []
            for w in seg["words"]:
                a, b = map_frame(w["startFrame"]), map_frame(w["endFrame"])
                words.append({"text": w["text"], "startFrame": a, "endFrame": max(b, a + 3)})
            name = f"segment_{p + 1:02d}.mp3"
            wav = tmp / f"seg{p}.wav"
            sf.write(wav, piece, SR)
            run(["ffmpeg", "-y", "-i", str(wav), "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "192k", str(out_audio / name)])
            frames = math.ceil(len(piece) / SR * FPS)
            new_segments.append({
                "id": p + 1,
                "text": seg["text"],
                "audioFile": f"{video}/audio/{name}",
                "startFrame": start_frame,
                "durationInFrames": frames,
                "durationSeconds": round(len(piece) / SR, 3),
                "sourceStartSeconds": round(s / SR, 3),
                "words": words,
            })
            print(f"  ¶{p + 1}: {round(chunks[i][0] / SR, 1)}–{round(chunks[j][1] / SR, 1)} s → {frames} frames")
            start_frame += frames + GAP_FRAMES

    total = start_frame - GAP_FRAMES
    timing = {
        "fps": FPS,
        "voice": f"recording:{recording.name}",
        "rate": "natural",
        "gapFrames": GAP_FRAMES,
        "totalDurationInFrames": total,
        "totalDurationSeconds": round(total / FPS, 3),
        "segments": new_segments,
    }
    (vdir / "timing.json").write_text(json.dumps(timing, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote public/{video}/timing.json ({timing['totalDurationSeconds']} s)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("video", help="video id, e.g. chatgpt-tokens")
    ap.add_argument("recording", type=Path)
    a = ap.parse_args()
    align(a.video, a.recording)
