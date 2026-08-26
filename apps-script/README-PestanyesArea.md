# Una pestanya per àrea, amb el detall per dia i hora

Crea dins del full de càlcul **una pestanya per cada Àrea d'Informació** (Fontalba,
Serra Cavallera, Coll de Meianell…) amb **totes les entrades d'aquella àrea
ordenades per dia i hora**.

S'instal·la **als dos fulls**: el de la Itinerància CEINR i el del Parc Natural.
El mateix codi serveix per als dos.

## Com queda cada pestanya

| Data | Hora | Tipus | Núm | Punt | …camps… | Observacions |
|------|------|-------|-----|------|---------|--------------|
| 05/07/2026 | 08:00 | Aparcament | 1 | Aparcament | 10 | |
| 05/07/2026 | 12:00 | Aparcament | 1 | Aparcament | 25 | ple |
| 06/07/2026 | 09:30 | Tram | 1 | Pista | 3 | |

Ordenat cronològicament, amb la fila de títols fixada perquè puguis filtrar i
ordenar des del mateix Google Sheets.

## ⚠️ Seguretat: no esborra cap dada

Això és el més important, perquè al full hi ha **dades oficials de tot un estiu**:

- La pestanya **`Registres` només es llegeix**. Mai s'hi escriu ni s'hi esborra res.
- Les pestanyes de **resums, gràfics i qualsevol pestanya teva no es toquen**.
- Només reescriu **les pestanyes que ha creat ell mateix** (les marca internament).
  Si troba una pestanya amb el mateix nom que **no** ha creat ell, **la deixa
  intacta** i t'ho diu.
- **No esborra cap pestanya, mai.**

Verificat amb 34 proves automàtiques que comproven, entre altres coses, que
`Registres` queda intacte i que no s'escriu enlloc que no sigui una pestanya
pròpia.

> **Consell abans d'instal·lar-ho:** fes una còpia de seguretat del full
> (*Fitxer → Fes-ne una còpia*). No hauria de caldre, però amb les dades d'un
> estiu val la pena.

## Instal·lació (un sol cop per full, ~5 minuts)

1. Obre el full de càlcul → **Extensions → Apps Script**.
2. A l'esquerra, fes **`+` → Script** i posa-li de nom **`PestanyesArea`**.
   *(D'aquesta manera **no toques gens el teu `Code.gs`**, que conté el codi que
   rep les dades de l'app i el lector del panell.)*
3. Enganxa tot el contingut de `PestanyesArea.gs` i desa (Ctrl+S).
4. A dalt, tria la funció **`instalarPestanyesArea`** i prem **Executa**.
5. Accepta els permisos. Sortirà «Google no ha verificat l'aplicació» →
   *Configuració avançada* → *Anar a (nom del projecte)*. És normal: és el teu
   propi script.

Fet això, les pestanyes es creen i **s'actualitzen soles cada hora**.

## Ús diari

- **No escriguis res dins d'aquestes pestanyes**: es refan senceres cada hora i
  perdries el que hi haguessis escrit. Si vols anotar coses, fes-ho en una
  pestanya a part (aquesta no la tocarà).
- Per refrescar-les a l'instant: a Apps Script, executa **`crearPestanyesArea`**.
- Si afegiu una àrea nova a l'app, la seva pestanya apareixerà sola.
- Si canvieu el nom d'una àrea, es crearà una pestanya nova amb el nom nou i
  **l'antiga es quedarà** (no s'esborra). La pots eliminar tu a mà si vols.
