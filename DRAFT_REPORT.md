# Draft report: localized-price-parse-kit

## Verdict

GO local strict, à relire avant toute publication. Le brouillon répond à un besoin petit, browser-friendly, sans dépendance runtime, avec une différenciation visible par rapport au signal historique.

## Candidat abandonné étudié

- Package signal: `parse-price`
- Version observée: `1.1.8`
- Dernier publish observé: il y a environ 7 ans sur npm.
- Usage observé: la page npm indique environ 5k téléchargements hebdomadaires et 12 dépendants; la recherche npm liste également `parse-price` autour de 25k téléchargements dans certains résultats agrégés.
- Licence: MIT.
- Scope: convertir des prix localisés affichés en nombre JavaScript.

## Score anti-emballement

- Usage actuel vérifié: 1.5/2. Téléchargements encore présents mais dépendants modestes.
- Abandon ou maintenance faible: 2/2. Dernier publish ancien.
- Scope livrable en 1 journée: 2/2. Parsing de prix affichés, pas de CLDR complet.
- Douleur utilisateur visible: 1.5/2. Besoin courant pour scraping, ecommerce, facturation et imports.
- Différenciation non triviale: 2/2. Résultat structuré, devise, diagnostics, chaîne décimale sûre, options explicites.

Total: 9/10.

## Différenciation en 1 journée

`localized-price-parse-kit` parse un prix localisé en résultat structuré avec chaîne décimale sûre, devise détectée, séparateurs retenus et diagnostics exploitables au lieu de retourner seulement un `Number` ou `NaN`.

## Alternatives maintenues ou proches

- `price-parser`: publié il y a environ 7 ans, API plus orientée extraction de prix multiples dans du texte, faible usage npm observé.
- `@prepair/parse-price`: publié il y a environ 5 ans, couvre devise + valeur pour une liste de devises, dépend d'un package de support locale.
- `format-price`: très ancien, combine parse et format, faible usage.
- `Intl.NumberFormat`: standard pour formater, mais ne parse pas les prix localisés.

Conclusion alternatives: pas de leader récent, maintenu, très supérieur et évident sur ce micro-besoin.

## Familles déjà couvertes

Rejet des familles déjà couvertes: json-html, array-table, json-csv simple, object-path, object-key-paths, terminal-table, text-similarity, svg-ast, frontmatter, data-url. Ce brouillon relève du parsing de prix localisés et ne recoupe pas ces familles.

## Nom retenu

Nom: `localized-price-parse-kit`.

Justification: le nom est explicite dans une liste npm/GitHub, reste cohérent avec les packages en `*-kit`, et décrit directement le domaine (`localized-price`) et l'action (`parse`). Il n'est pas confusable avec `parse-price`, `price-parser` ou `format-price`.

## Justification browser-friendly

Le coeur est TypeScript pur, sans `fs`, `path`, `node:url`, `Buffer`, `process`, module natif ou accès réseau. Les seules API utilisées sont les chaînes, expressions régulières et objets JavaScript standards disponibles dans un navigateur moderne.

## CLI

Pas de CLI créée. Une CLI n'apporte pas de valeur naturelle forte pour ce besoin: la lib vise surtout les imports de données, formulaires, scrapers et pipelines applicatifs. Une CLI pourrait être ajoutée plus tard pour nettoyer un CSV, mais ce serait un autre scope.

## API proposée

- `parseLocalizedPrice(input, options?)`: retourne un résultat discriminé `ok: true/false`.
- `parseLocalizedPriceParts(input, options?)`: raccourci vers les parties numériques ou `null`.
- Options: `decimalSeparator`, `allowNegative`, `allowCurrencyCode`, `maxFractionDigits`.

## Risques et limites

- Pas une implémentation CLDR complète.
- La détection devise est volontairement courte et conservatrice.
- Les heuristiques de séparateurs couvrent les cas courants, pas tous les formats mondiaux.
- Le `value: number` peut perdre de la précision sur de très grands montants; `decimal` est la valeur recommandée pour le stockage.

## Ce qui manque avant publication

- Vérifier la disponibilité npm du nom avec une connexion fiable.
- Ajouter plus de devises seulement si un cas utilisateur réel le justifie.
- Tester dans un bundler navigateur.
- Relire la stratégie pour montants sans décimales et séparateur unique ambigu (`1.234`).
- Éventuellement ajouter une documentation courte sur limites et sécurité de précision.

## État Git local du brouillon

Git local initialisé dans le dossier du brouillon uniquement. `git branch -M main` a d'abord signalé une erreur de verrouillage `HEAD.lock`, mais le dépôt est ensuite apparu sur `main` et le commit local a réussi.

- Commit local: `b11f0ba Create localized-price-parse-kit draft`
- Remote: aucun remote ajouté.

## Validations locales

- `npm install`: OK.
- `npm run typecheck`: OK.
- `npm test`: OK, 10 tests passés.
- `npm run build`: OK.
- `npm pack --dry-run`: premier essai échoué à cause de permissions sur le cache utilisateur `~/.npm`; second essai OK avec `npm_config_cache=/private/tmp/localized-price-parse-kit-npm-cache`.

## Verdict humain recommandé

Relire le brouillon demain matin. Le candidat est assez solide pour review locale, mais la publication ne devrait être envisagée qu'après vérification du nom npm et quelques tests navigateur.
