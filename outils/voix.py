#!/usr/bin/env python3
"""Enregistre les voix du jeu (dossier voix/) avec Piper, à partir des répliques de game.js.

pip install piper-tts ; ffmpeg requis ; modèles fr_FR-{upmc-medium,siwis-medium,mls-medium}.onnx
Usage : python3 outils/voix.py DOSSIER_DES_MODELES
"""
import json, os, random, re, subprocess, sys, tempfile, unicodedata, wave
from piper import PiperVoice, SynthesisConfig
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'voix'); MODELS = sys.argv[1]
# modèle, locuteur, hauteur (1 = naturelle), lenteur, expressivité, effet
CAST = [('upmc-medium', 1, 1.05, .97, .75, ''), ('siwis-medium', None, 1.17, 1.05, .7, ''), ('upmc-medium', 0, .94, 1.08, .6, ''),
        ('upmc-medium', 1, .85, 1.08, .6, 'bass=g=2:f=140,'), ('siwis-medium', None, .93, .95, .8, ''), ('upmc-medium', 1, .89, 1.2, .55, '')]
OWL = ('upmc-medium', 0, 1.1, 1.15, .5, '')
REF = ['Reï !', 'Hajimé !', 'Youko !', 'Ippone !', 'Waza ari !', 'Point décisif !']
CRI = ['Yaaa !', 'Haaa !', 'Tchaaa !']; AIE = ['Aïe !', 'Ouh !']
slug = lambda s: re.sub(r'[^a-z]+', '-', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()).strip('-')
src = open(os.path.join(ROOT, 'game.js')).read(); block = src[src.index('const TALK ='):]; block = block[:block.index('}];') + 3]
talk = json.loads(subprocess.check_output(['node', '-e', block + ';console.log(JSON.stringify(TALK))']))
jobs = []
for i, t in enumerate(talk):
    jobs += [(f'{i}-{slug(s)}', s, CAST[i], False) for s in t['in'] + t['pt'] + t['ko'] + [t['win']]]
    jobs += [(f'{i}-cri-{k}', s, CAST[i], True) for k, s in enumerate(CRI)] + [(f'{i}-aie-{k}', s, CAST[i], True) for k, s in enumerate(AIE)]
jobs += [('arbitre-' + slug(s), s, OWL, False) for s in REF]
tmp = tempfile.mkdtemp()
def synth(v, text, spk, slow, expr, path):
    with wave.open(path, 'wb') as w: v.synthesize_wav(text, w, SynthesisConfig(speaker_id=spk, length_scale=slow, noise_scale=expr, noise_w_scale=.8))
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
def ff(*a): subprocess.run(['ffmpeg', '-y', '-v', 'error', *a], check=True)
MP3 = ['-ac', '1', '-ar', '24000', '-b:a', '56k']
for model in sorted({j[2][0] for j in jobs}):
    v = PiperVoice.load(f'{MODELS}/fr_FR-{model}.onnx')
    for name, text, (m, spk, pitch, slow, expr, color), cry in jobs:
        if m != model: continue
        raw = f'{tmp}/{name}.wav'; synth(v, text, spk, slow * (1.25 if cry else 1), expr, raw)
        # les cris montent d'un ton et saturent légèrement, comme une voix poussée
        fx = f'rubberband=pitch={pitch * (1.1 if cry else 1)}:formant=shifted,' + color + ('volume=9dB,asoftclip=type=tanh,' if cry else '') + 'highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,aecho=0.9:0.5:38|71:0.10|0.06,'
        ff('-i', raw, '-af', TRIM + ',' + fx + 'loudnorm=I=-17:TP=-2,apad=pad_dur=0.05', *MP3, f'{OUT}/{name}.mp3')
# public : une centaine d'acclamations de 60 personnes différentes, mélangées et mises à distance
random.seed(7); v = PiperVoice.load(f'{MODELS}/fr_FR-mls-medium.onnx'); D = 6; SR = 22050
import numpy as np
mix = np.zeros((SR * D, )); rng = np.random.default_rng(7)
for k in range(110):
    p = f'{tmp}/f.wav'; synth(v, random.choice(['Ouais !', 'Bravo !', 'Allez !', 'Ouaaaais !', 'Hourra !', 'Ouh ouh !', 'Super !', 'Aaaah !']), random.randrange(125), random.uniform(1, 1.7), .8, p)
    with wave.open(p) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    a = a[:int(1.3 * SR)] * np.minimum(1, np.linspace(6, 0, len(a[:int(1.3 * SR)])))
    a = a / (np.sqrt((a ** 2).mean()) + 1e-6) * .05 * random.uniform(.4, 1); at = int(random.random() ** 1.5 * (D - 1.6) * SR); n = min(len(a), len(mix) - at); mix[at:at + n] += a[:n]
for k in range(1500): # applaudissements
    at = int(rng.random() * (D - .1) * SR); n = int(SR * .03); mix[at:at + n] += rng.normal(size=n) * np.exp(-np.arange(n) / (SR * .005)) * .13 * rng.random()
mix /= np.abs(mix).max() * 1.05
with wave.open(f'{tmp}/foule.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
ff('-i', f'{tmp}/foule.wav', '-af', 'highpass=f=150,lowpass=f=6500,aecho=0.8:0.7:60|113|190:0.35|0.25|0.15,acompressor=threshold=-22dB:ratio=4,loudnorm=I=-18:TP=-2,afade=t=in:d=0.12', *MP3, f'{OUT}/foule.mp3')
print(len(jobs) + 1, 'fichiers')
