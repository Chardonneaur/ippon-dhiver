# Ippon d'Hiver

Un duel de karaté au point, sous la neige, dans le navigateur. Un joueur, un tournoi de cinq combats. Jouable aussi au doigt sur téléphone.

**Jouer : https://chardonneaur.github.io/ippon-dhiver/**

Pour l'offrir, ajoutez un prénom à l'adresse : `#pour=Prénom`.

| Action | Touche (AZERTY) |
|---|---|
| Se déplacer, sauter, se baisser | flèches |
| Poing, pied, garde | Q, S, D |

Échap ramène au menu.

## Mode webcam

Facultatif : poings, pieds, garde, pas de côté, accroupi et saut se font pour de vrai, après un court tutoriel. Il faut 2 à 3 mètres de recul. L'image est analysée dans le navigateur : rien n'est envoyé ni enregistré.

HTML, canvas et Web Audio. Personnages, répliques, décors, voix et musique originaux. La détection de posture utilise [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Google, licence Apache 2.0), hébergé dans `vendor/mediapipe`.
