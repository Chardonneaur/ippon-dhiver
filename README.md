# Ippon d'Hiver

Un duel de karaté au point, sous la neige, dans le navigateur. Un joueur (tournoi de cinq combats) ou deux joueurs sur le même clavier. Jouable aussi au doigt sur téléphone, en mode tournoi.

**Jouer : https://chardonneaur.github.io/ippon-dhiver/**

Pour l'offrir, ajoutez un prénom à l'adresse : `#pour=Prénom`.

| | Joueur 1 (AZERTY) | Joueur 2 |
|---|---|---|
| Se déplacer, sauter, se baisser | Q D, Z, S | flèches |
| Poing, pied, garde | F, G, H | K, L, M |

En tournoi, les deux jeux de touches fonctionnent. Échap ramène au menu.

## Mode webcam

Facultatif : poings, pieds, garde, pas de côté, accroupi et saut se font pour de vrai, après un court tutoriel. Il faut 2 à 3 mètres de recul. L'image est analysée dans le navigateur : rien n'est envoyé ni enregistré.

HTML, canvas et Web Audio. Personnages, décors et musique originaux. La détection de posture utilise [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Google, licence Apache 2.0), hébergé dans `vendor/mediapipe`.
