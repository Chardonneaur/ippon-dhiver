# Ippon d'Hiver

Un duel de karaté au point, sous la neige, dans le navigateur. Un joueur, un tournoi de cinq combats, en vue 3e ou 1re personne. Jouable aussi au doigt sur téléphone.

**Jouer : https://chardonneaur.github.io/ippon-dhiver/**

Pour l'offrir, ajoutez un prénom à l'adresse : `#pour=Prénom`.

| Action | Touche (AZERTY) |
|---|---|
| Se déplacer, sauter, se baisser | flèches |
| Poing, pied, garde | Q, S, D |

Échap ramène au menu.

Sortir du tatami est une faute, qui donne 1 point à l'adversaire. Être poussé dehors ne compte pas.

## Point de vue

Le menu propose la vue **3e personne** (de côté) ou **1re personne** (à travers les yeux du combattant). Les touches sont les mêmes ; en 1re personne, → avance toujours vers l'adversaire et ← recule. Le choix vaut aussi pour le mode webcam.

Les combattants se saluent avant le combat, et le vainqueur fête sa victoire. Un coup de poing ou de pied passe ces scènes.

## Mode webcam

Facultatif : poings, pieds, garde, pas de côté, accroupi et saut se font pour de vrai, après un court tutoriel. En 1re personne, on avance d'un pas vers l'écran, on recule d'un pas en arrière, et les poings à l'écran suivent vos bras. Il faut 2 à 3 mètres de recul. L'image est analysée dans le navigateur : rien n'est envoyé ni enregistré.

HTML, canvas et Web Audio. Personnages, décors, bruitages et musique originaux. La détection de posture utilise [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Google, licence Apache 2.0), hébergé dans `vendor/mediapipe`.
