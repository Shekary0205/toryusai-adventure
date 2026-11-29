"""Original, deterministic cinematic score. No samples or third-party recordings.

Render with NumPy, then encode the resulting WAV with afconvert or ffmpeg.
The 24.8-second master covers awakening (15.6s) and seal (9.2s). Wind and impacts
are printed into the master so pause/seek/mute keep the entire mix in sync.
"""
from pathlib import Path
import json
import numpy as np
import wave as wavefile

RATE = 44100
DURATION = 24.8
N = round(RATE * DURATION)
rng = np.random.default_rng(20261012)
music = np.zeros((N, 2), dtype=np.float64)
weather = np.zeros_like(music)

def filtered(audio, low=None, high=None):
    frequencies = np.fft.rfftfreq(len(audio), 1 / RATE)
    gain = np.ones_like(frequencies)
    if high:
        gain *= 1 / np.sqrt(1 + (frequencies / high) ** 4)
    if low:
        gain *= np.sqrt(1 - 1 / (1 + (frequencies / low) ** 4))
    if audio.ndim == 2:
        gain = gain[:, None]
    return np.fft.irfft(np.fft.rfft(audio, axis=0) * gain, n=len(audio), axis=0)

def convolve(a, b):
    length = 1 << (len(a) + len(b) - 2).bit_length()
    return np.fft.irfft(np.fft.rfft(a, length) * np.fft.rfft(b, length), length)[:len(a)]

def fade(length, attack, release):
    t = np.arange(length) / RATE
    a = np.clip(t / attack, 0, 1)
    r = np.clip((length / RATE - t) / release, 0, 1)
    return np.sin(a * np.pi / 2) ** 2 * np.sin(r * np.pi / 2) ** 2

def add(bus, wave, at, gain=1, pan=0):
    start = round(at * RATE)
    count = min(len(wave), N - start)
    if count <= 0:
        return
    if wave.ndim == 1:
        angle = (pan + 1) * np.pi / 4
        wave = np.column_stack((wave * np.cos(angle), wave * np.sin(angle)))
    bus[start:start + count] += wave[:count] * gain

def note(midi, duration, voice='strings'):
    t = np.arange(round(duration * RATE)) / RATE
    frequency = 440 * 2 ** ((midi - 69) / 12)
    stereo = np.zeros((len(t), 2))
    for channel in range(2):
        for player in range(3):
            detune = 2 ** (([-7, 1, 8][player] + channel * 2) / 1200)
            phase = 2 * np.pi * frequency * detune * t
            phase += .075 * np.sin(2 * np.pi * (4.7 + player * .29) * t + channel)
            phase += rng.uniform(0, 2 * np.pi)
            for harmonic in range(1, 15):
                hz = frequency * harmonic
                if voice == 'brass':
                    weight = harmonic ** -.95 * np.exp(-(hz / 2100) ** 2)
                    weight *= 1 + .7 * np.exp(-((hz - 700) / 420) ** 2)
                else:
                    weight = harmonic ** -1.3 * np.exp(-(hz / 2600) ** 2)
                    weight *= 1 + .45 * np.exp(-((hz - 1300) / 750) ** 2)
                stereo[:, channel] += np.sin(phase * harmonic) * weight / 6
    envelope = fade(len(t), .24 if voice == 'brass' else .65, .65 if voice == 'brass' else .85)
    return stereo * envelope[:, None]

def chord(at, duration, notes, gain, voice='strings'):
    for midi in notes:
        add(music, note(midi, duration, voice), at, gain)

# Bowed low strings grow into broad horn/ensemble chords. No bells or arpeggio SFX.
sections = [
    (0, 3.45, [38, 45, 50, 57], .034),
    (3.1, 1.95, [34, 41, 50, 53], .045),
    (4.65, 1.95, [36, 43, 50, 55], .05),
    (6.2, 3.6, [38, 45, 50, 53, 57, 62], .07),
    (9.3, 3.6, [34, 41, 50, 53, 58, 62], .062),
    (12.4, 3.5, [36, 43, 50, 55, 60], .044),
    (15.6, 3.5, [38, 45, 50, 53, 57], .057),
    (18.7, 1.95, [36, 43, 50, 55, 58], .065),
    (20.3, 4.5, [38, 45, 50, 54, 57, 62], .064),
]
for at, duration, notes, gain in sections:
    chord(at, duration, notes, gain)
for at, notes, duration, gain in [
    (6.2, [50, 57, 62, 65], 3.1, .075),
    (9.3, [46, 53, 58, 62], 3.2, .066),
    (15.6, [50, 57, 62], 2.9, .055),
    (18.7, [48, 55, 62], 1.7, .05),
    (20.3, [50, 57, 62, 66], 4.5, .07),
]:
    chord(at, duration, notes, gain, 'brass')

# A low ostinato gives forward motion without a bright lead melody.
for start, end, root in [(3.1, 6.15, 38), (6.2, 9.3, 38), (9.3, 12.4, 34), (15.6, 18.7, 38), (18.7, 20.2, 36)]:
    for i, at in enumerate(np.arange(start, end - .1, .3875)):
        wave = note(root + (7 if i % 4 == 2 else 12 if i % 4 == 3 else 0), .34)
        # Short, close-miked bow strokes rather than a long pad envelope.
        wave /= np.maximum(fade(len(wave), .65, .85)[:, None], .00001)
        wave *= fade(len(wave), .025, .17)[:, None]
        add(music, wave, at, .055 if start >= 6.2 else .035)

def drum(at, strength=1, low=53):
    t = np.arange(round(2.5 * RATE)) / RATE
    phase = 2 * np.pi * (low * t + 2.8 * (1 - np.exp(-t * 18)))
    wave = np.sin(phase) * np.exp(-t * 2.7)
    for multiple, level, decay in [(1.49, .3, 4), (2.14, .15, 7), (2.73, .08, 11)]:
        wave += np.sin(phase * multiple) * level * np.exp(-t * decay)
    noise = filtered(rng.normal(0, 1, len(t)), high=1500)
    wave += noise * .7 * np.exp(-t * 30)
    wave *= np.minimum(1, t / .004)
    add(music, wave, at, strength * .33, -.08)

for at, strength in [(2.9, .45), (4.65, .6), (5.42, .38), (5.8, .48), (6.2, 1.4), (7.75, .75), (9.3, 1), (10.85, .7), (12.4, .65), (15.6, .85), (17.15, .6), (18.7, .85), (19.47, .45), (19.85, .62), (20.3, 1.5)]:
    drum(at, strength)

# Preserve the moving band-pass wind from the existing effect; extend it into
# a continuous storm bed and let it recede as the camera pulls back.
def gust(at, duration, level, reverse=False):
    t = np.arange(round(duration * RATE)) / RATE
    p = t / duration
    raw = rng.normal(0, .6, len(t))
    low = filtered(raw, low=140, high=550)
    high = filtered(raw, low=550, high=2300)
    swell = np.sin(p * np.pi) ** 2
    wave = (low * (1 - swell * .5) + high * swell) * swell
    pan = np.linspace(.7 if reverse else -.7, -.7 if reverse else .7, len(t))
    stereo = np.column_stack((wave * np.cos((pan + 1) * np.pi / 4), wave * np.sin((pan + 1) * np.pi / 4)))
    add(weather, stereo, at, level)

for args in [(1.5, 4.2, .5), (3.7, 4.2, .7, True), (5.9, 4.5, .72), (8.3, 4.0, .45, True), (11.0, 3.8, .28), (15.6, 3.0, .32, True), (18.0, 2.5, .5)]:
    gust(*args)
for at in [6.2, 20.3]:
    t = np.arange(round(3.1 * RATE)) / RATE
    air = filtered(rng.normal(0, 1, len(t)), high=2600)
    add(weather, air * np.exp(-t * 2.1) * np.minimum(1, t / .012), at, .14)
    rumble = np.sin(2 * np.pi * (31 * t + 2.5 * (1 - np.exp(-t * 9))))
    add(weather, rumble * np.exp(-t * 1.4) * np.minimum(1, t / .008), at, .22)

# An original synthetic hall impulse gives the ensemble depth without muddying
# the wind or the initial drum attacks. The whole score resolves into silence.
ir_t = np.arange(round(2.3 * RATE)) / RATE
mix = music + weather
for channel in range(2):
    impulse = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 3.4)
    impulse[:round(.028 * RATE)] = 0
    impulse = filtered(impulse, high=4600)
    impulse /= np.sqrt(np.sum(impulse ** 2))
    mix[:, channel] += convolve(music[:, channel], impulse) * .27
mix = filtered(mix, low=25)
mix *= fade(N, .15, 2.5)[:, None]
mix = np.tanh(mix * 1.35)
mix *= .89 / np.max(np.abs(mix))
destination = Path('tmp/awakening-music-qa')
destination.mkdir(parents=True, exist_ok=True)
with wavefile.open(str(destination / 'ryuryu-awakening-cinematic.wav'), 'wb') as wav:
    wav.setnchannels(2); wav.setsampwidth(2); wav.setframerate(RATE)
    wav.writeframes(np.int16(np.clip(mix, -1, 1) * 32767).tobytes())
stats = {'duration': DURATION, 'sample_rate': RATE, 'peak': float(np.max(np.abs(mix))), 'rms': float(np.sqrt(np.mean(mix ** 2))), 'stereo_difference_rms': float(np.sqrt(np.mean((mix[:, 0] - mix[:, 1]) ** 2)))}
(destination / 'render-stats.json').write_text(json.dumps(stats, indent=2))
print(json.dumps(stats))
